/**
 * Minimal MP4 inspector. Runs in the browser (or Node 18+) using only fetch().
 * It reads just the `moov` atom (usually a few hundred KB) via HTTP Range requests,
 * so the video itself is never fully downloaded when the server supports Range.
 */

const HEAD_BYTES = 256 * 1024;
const fourcc = (d, o) =>
  String.fromCharCode(d.getUint8(o), d.getUint8(o + 1), d.getUint8(o + 2), d.getUint8(o + 3));

function boxes(d, start, end) {
  const out = [];
  let o = start;
  while (o + 8 <= end) {
    let size = d.getUint32(o);
    const type = fourcc(d, o + 4);
    let hdr = 8;
    if (size === 1) {
      if (o + 16 > end) break;
      size = d.getUint32(o + 8) * 4294967296 + d.getUint32(o + 12);
      hdr = 16;
    } else if (size === 0) {
      size = end - o;
    }
    if (size < hdr) break;
    if (o + size > end) size = end - o;
    out.push({ type, start: o, body: o + hdr, end: o + size });
    o += size;
  }
  return out;
}

const child = (d, parent, type, skip = 0) =>
  boxes(d, parent.body + skip, parent.end).find((b) => b.type === type);

/* ---------- byte source with Range support ---------- */
class Source {
  constructor(url, signal, maxFull = 80 * 1024 * 1024, headers = {}) {
    this.url = url;
    this.signal = signal;
    this.maxFull = maxFull;
    this.headers = headers;
    this.total = null;
    this.full = null;
    this.head = null;
  }

  async whole() {
    const res = await fetch(this.url, { headers: this.headers, signal: this.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const len = Number(res.headers.get("content-length") || 0);
    if (len > this.maxFull) {
      res.body?.cancel();
      throw new Error("File too large to inspect.");
    }
    this.full = new Uint8Array(await res.arrayBuffer());
    this.total = this.full.length;
  }

  async read(start, length) {
    if (this.full) return this.full.subarray(start, Math.min(start + length, this.full.length));
    if (this.head && (start + length <= this.head.length || this.head.length < HEAD_BYTES)) {
      return this.head.subarray(start, Math.min(start + length, this.head.length));
    }
    let res;
    try {
      res = await fetch(this.url, {
        headers: { ...this.headers, Range: `bytes=${start}-${start + length - 1}` },
        signal: this.signal
      });
    } catch (err) {
      if (err?.name === "AbortError") throw err;
      try {
        await this.whole();
      } catch (e2) {
        if (e2?.name === "AbortError") throw e2;
        throw new Error("Video stream unreadable (connection failed or blocked by video host).");
      }
      return this.full.subarray(start, Math.min(start + length, this.full.length));
    }
    if (res.status === 206) {
      const m = res.headers.get("content-range")?.match(/\/(\d+)$/);
      if (m) this.total = Number(m[1]);
      const buf = new Uint8Array(await res.arrayBuffer());
      if (start === 0) this.head = buf;
      return buf;
    }
    if (res.status === 200) {
      const len = Number(res.headers.get("content-length") || 0);
      if (len > this.maxFull) {
        res.body?.cancel();
        throw new Error("File too large to inspect.");
      }
      this.full = new Uint8Array(await res.arrayBuffer());
      this.total = this.full.length;
      return this.full.subarray(start, Math.min(start + length, this.full.length));
    }
    if (res.status === 416) return new Uint8Array(0);
    throw new Error(`HTTP ${res.status}`);
  }
}

/* ---------- track parsing ---------- */
const AVC_PROFILES = { 66: "Baseline", 77: "Main", 88: "Extended", 100: "High", 110: "High 10", 122: "High 4:2:2", 244: "High 4:4:4" };
const HEVC_PROFILES = { 1: "Main", 2: "Main 10", 3: "Main Still", 4: "RExt" };
const DOLBY_ENTRIES = new Set(["dvh1", "dvhe", "dav1", "dvav", "dva1"]);

function parseVideoTrack(d, mdia) {
  const res = {
    width: null, height: null, fps: null, bitrate: null,
    codec: null, hdr: null, hdrNote: null, compressor: null,
    mediaSeconds: null, firstSample: null
  };

  const mdhd = child(d, mdia, "mdhd");
  let timescale = 0;
  if (mdhd) timescale = d.getUint8(mdhd.body) === 1 ? d.getUint32(mdhd.body + 20) : d.getUint32(mdhd.body + 12);

  const minf = child(d, mdia, "minf");
  const stbl = minf && child(d, minf, "stbl");
  if (!stbl) return res;

  const stsd = child(d, stbl, "stsd");
  if (stsd) {
    const entry = boxes(d, stsd.body + 8, stsd.end)[0];
    if (entry) {
      const type = entry.type;
      res.width = d.getUint16(entry.body + 24);
      res.height = d.getUint16(entry.body + 26);

      const nameLen = Math.min(d.getUint8(entry.body + 42), 31);
      let compressor = "";
      for (let i = 0; i < nameLen && entry.body + 43 + i < entry.end; i++) {
        const c = d.getUint8(entry.body + 43 + i);
        if (c >= 32 && c < 127) compressor += String.fromCharCode(c);
      }
      res.compressor = compressor.trim() || null;

      const kids = boxes(d, entry.body + 78, entry.end);
      const avcC = kids.find((b) => b.type === "avcC");
      const hvcC = kids.find((b) => b.type === "hvcC");
      const colr = kids.find((b) => b.type === "colr" && fourcc(d, b.body) === "nclx");
      const dolby = kids.find((b) => b.type === "dvcC" || b.type === "dvvC");
      const hdrStatic = kids.some((b) => b.type === "mdcv" || b.type === "clli");

      let bitDepth = 8;
      if (avcC) {
        const prof = d.getUint8(avcC.body + 1);
        const lvl = d.getUint8(avcC.body + 3);
        res.codec = `H.264 ${AVC_PROFILES[prof] || `profile ${prof}`} L${(lvl / 10).toFixed(1)}`;
        if (prof >= 110) bitDepth = 10;
      } else if (hvcC) {
        const prof = d.getUint8(hvcC.body + 1) & 0x1f;
        const lvl = d.getUint8(hvcC.body + 12);
        bitDepth = (d.getUint8(hvcC.body + 17) & 7) + 8;
        res.codec = `HEVC ${HEVC_PROFILES[prof] || `profile ${prof}`} L${(lvl / 30).toFixed(1)}`;
      } else if (type === "av01") res.codec = "AV1";
      else if (type === "vp09") res.codec = "VP9";
      else res.codec = type;

      let transfer = 0;
      if (colr) transfer = d.getUint16(colr.body + 6);
      if (dolby || DOLBY_ENTRIES.has(type)) res.hdr = "Dolby Vision";
      else if (transfer === 16) res.hdr = "HDR10";
      else if (transfer === 18) res.hdr = "HLG";
      else if ((transfer === 0 || transfer === 2) && hdrStatic && bitDepth >= 10) res.hdr = "HDR10";
      else {
        res.hdr = "False";
        if (!colr && bitDepth > 8) {
          res.hdrNote = "10-bit video without container color info (colr); HDR cannot be confirmed and is reported as False.";
        }
      }

      if (hvcC) res.firstSample = { offset: -1, size: 0, lengthSize: (d.getUint8(hvcC.body + 21) & 3) + 1, hevc: true };
    }
  }

  const stts = child(d, stbl, "stts");
  if (stts && timescale) {
    const n = d.getUint32(stts.body + 4);
    let samples = 0, ticks = 0;
    for (let i = 0; i < n && stts.body + 8 + i * 8 + 8 <= stts.end; i++) {
      const c = d.getUint32(stts.body + 8 + i * 8);
      const delta = d.getUint32(stts.body + 12 + i * 8);
      samples += c;
      ticks += c * delta;
    }
    if (samples && ticks) {
      res.mediaSeconds = ticks / timescale;
      res.fps = Math.round((samples / res.mediaSeconds) * 100) / 100;
    }
  }

  const stsz = child(d, stbl, "stsz");
  if (stsz && res.mediaSeconds) {
    const fixed = d.getUint32(stsz.body + 4);
    const count = d.getUint32(stsz.body + 8);
    let bytes = 0;
    if (fixed) bytes = fixed * count;
    else {
      for (let i = 0; i < count && stsz.body + 12 + i * 4 + 4 <= stsz.end; i++) {
        bytes += d.getUint32(stsz.body + 12 + i * 4);
      }
    }
    if (bytes) res.bitrate = Math.round((bytes * 8) / res.mediaSeconds);
  }

  if (res.firstSample && stsz) {
    const stco = child(d, stbl, "stco");
    const co64 = child(d, stbl, "co64");
    const fixed = d.getUint32(stsz.body + 4);
    const count = d.getUint32(stsz.body + 8);
    let offset = -1;
    if (stco && d.getUint32(stco.body + 4) > 0) offset = d.getUint32(stco.body + 8);
    else if (co64 && d.getUint32(co64.body + 4) > 0) {
      offset = d.getUint32(co64.body + 8) * 4294967296 + d.getUint32(co64.body + 12);
    }
    const size = count > 0 ? (fixed || d.getUint32(stsz.body + 12)) : 0;
    if (offset >= 0 && size > 0) {
      res.firstSample.offset = offset;
      res.firstSample.size = size;
    } else {
      res.firstSample = null;
    }
  }
  return res;
}

/* ---------- HDR10+ (SMPTE ST 2094-40) ---------- */
function unescapeRbsp(b) {
  const out = new Uint8Array(b.length);
  let n = 0, zeros = 0;
  for (let i = 0; i < b.length; i++) {
    if (zeros >= 2 && b[i] === 3) { zeros = 0; continue; }
    out[n++] = b[i];
    zeros = b[i] === 0 ? zeros + 1 : 0;
  }
  return out.subarray(0, n);
}

function seiHasHdr10Plus(rbsp) {
  const b = unescapeRbsp(rbsp);
  let i = 0;
  while (i + 2 <= b.length) {
    let type = 0, size = 0;
    while (i < b.length && b[i] === 0xff) { type += 255; i++; }
    if (i >= b.length) break;
    type += b[i++];
    while (i < b.length && b[i] === 0xff) { size += 255; i++; }
    if (i >= b.length) break;
    size += b[i++];
    if (type === 4 && size >= 6 && i + 6 <= b.length &&
        b[i] === 0xb5 && b[i + 1] === 0x00 && b[i + 2] === 0x3c && b[i + 3] === 0x00 && b[i + 4] === 0x01 && b[i + 5] === 0x04) return true;
    i += size;
  }
  return false;
}

async function readHdr10Plus(src, sample) {
  const buf = await src.read(sample.offset, Math.min(sample.size, 32 * 1024));
  if (buf.length < sample.lengthSize + 3) return null;
  let o = 0;
  while (o + sample.lengthSize + 2 <= buf.length) {
    let len = 0;
    for (let i = 0; i < sample.lengthSize; i++) len = len * 256 + buf[o + i];
    o += sample.lengthSize;
    if (len < 2 || o + len > buf.length) break;
    const nalType = (buf[o] >> 1) & 0x3f;
    if (nalType < 32) break;
    if (nalType === 39 && seiHasHdr10Plus(buf.subarray(o + 2, o + len))) return true;
    o += len;
  }
  return false;
}

const TAG_NAMES = {
  "\u00a9ART": "artist", "\u00a9nam": "title", "\u00a9cmt": "comment", "\u00a9too": "encoder", "\u00a9swr": "software",
  "desc": "description", "\u00a9alb": "album", "\u00a9wrt": "writer", "\u00a9gen": "genre", "aART": "albumArtist", "cprt": "copyright"
};

const MDTA_NAMES = {
  title: "title", artist: "artist", comment: "comment", description: "description", album: "album",
  copyright: "copyright", encoder: "encoder", software: "software", composer: "writer", genre: "genre", album_artist: "albumArtist"
};

function parseTags(d, moov, all = []) {
  const tags = {};
  const dec = new TextDecoder("utf-8");
  const metas = boxes(d, moov.body, moov.end).filter((b) => b.type === "meta");
  for (const udta of boxes(d, moov.body, moov.end).filter((b) => b.type === "udta")) {
    metas.push(...boxes(d, udta.body, udta.end).filter((b) => b.type === "meta"));
  }
  for (const meta of metas) {
    const qt = meta.body + 8 <= meta.end && fourcc(d, meta.body + 4) === "hdlr";
    const inner = boxes(d, qt ? meta.body : meta.body + 4, meta.end);
    const ilst = inner.find((b) => b.type === "ilst");
    if (!ilst) continue;

    const names = [];
    const keys = inner.find((b) => b.type === "keys");
    if (keys && keys.body + 8 <= keys.end) {
      const count = d.getUint32(keys.body + 4);
      let o = keys.body + 8;
      for (let i = 0; i < count && o + 8 <= keys.end; i++) {
        const size = d.getUint32(o);
        if (size < 8 || o + size > keys.end) break;
        names.push(dec.decode(new Uint8Array(d.buffer, d.byteOffset + o + 8, size - 8)));
        o += size;
      }
    }

    for (const item of boxes(d, ilst.body, ilst.end)) {
      const data = boxes(d, item.body, item.end).find((b) => b.type === "data");
      if (!data || data.end - (data.body + 8) <= 0) continue;
      const value = dec.decode(new Uint8Array(d.buffer, d.byteOffset + data.body + 8, data.end - data.body - 8)).replace(/\0+$/, "").trim();
      let key = TAG_NAMES[item.type] || item.type;
      if (item.type.charCodeAt(0) === 0) {
        const index = d.getUint32(item.start + 4);
        const raw = names[index - 1]?.toLowerCase().replace(/^com\.apple\.quicktime\./, "");
        key = raw ? MDTA_NAMES[raw] || raw : `item${index}`;
      }
      if (value) all.push([key, value]);
      if (value && !(key in tags)) tags[key] = value;
    }
  }
  return tags;
}

const METHOD_RE = /method|patched by|compressbase|editingnews|ryzen/i;
const HIDZZ_RE = /(?:TikTok Enhancer by )?HIDZZ Method[\x20-\x7e]*/i;
const NAME_TAGS = ["artist", "comment", "title", "encoder"];
const isName = (v) => !/^(\{|\[|vid:|lavf|lavc|lavu|libav|ffmpeg|handbrake|x26[45])/i.test(v) && !/^[0-9a-f]{32}$/i.test(v) && /[a-z]/i.test(v);

export function joinNames(values) {
  const list = values.map((v) => v.replace(/\s+/g, " ").trim().slice(0, 160)).filter(Boolean);
  list.sort((a, b) => Number(HIDZZ_RE.test(b)) - Number(HIDZZ_RE.test(a)));
  const unique = list.filter((v, i) => !list.some((o, j) =>
    j !== i && o.toLowerCase().includes(v.toLowerCase()) && (o.length > v.length || j < i)));
  return unique.length ? unique.join(" + ") : null;
}

function detectSignature(all, moovBytes) {
  const raw = new TextDecoder("latin1").decode(moovBytes);
  const hidzz = all.find(([, v]) => HIDZZ_RE.test(v))?.[1] ?? raw.match(HIDZZ_RE)?.[0];
  const names = NAME_TAGS.flatMap((tag) => all.filter(([k, v]) => k === tag && isName(v)).map(([, v]) => v));
  for (const [k, v] of all) if (!NAME_TAGS.includes(k) && METHOD_RE.test(v) && isName(v)) names.push(v);
  if (hidzz) names.unshift(hidzz);
  if (names.length) return joinNames(names);

  return joinNames([
    raw.match(/[\x20-\x7e]{0,60}method[\x20-\x7e]{0,100}/i)?.[0],
    raw.match(/patched by [\x20-\x7e]{1,60}/i)?.[0],
    raw.match(/[a-z0-9-]*editingnews\.com/i)?.[0],
    raw.match(/\bryzen\b/i)?.[0]
  ].filter((v) => !!v));
}

function jsonEncoder(value, depth = 0) {
  if (!value || typeof value !== "object" || depth > 4) return null;
  for (const [k, v] of Object.entries(value)) {
    if (/encoder|software/i.test(k) && typeof v === "string" && v.trim()) return v.trim();
  }
  for (const v of Object.values(value)) {
    const found = jsonEncoder(v, depth + 1);
    if (found) return found;
  }
  return null;
}

function detectEncoder(tags, compressor, moovBytes) {
  const parts = [];
  const add = (v) => {
    const t = v?.replace(/\s+/g, " ").trim();
    if (t && !parts.some((p) => p.toLowerCase() === t.toLowerCase())) parts.push(t.slice(0, 120));
  };
  add(tags.encoder);
  add(tags.software);
  for (const v of Object.values(tags)) {
    if (!v.startsWith("{")) continue;
    try { add(jsonEncoder(JSON.parse(v))); } catch { /* not valid JSON */ }
  }
  add(compressor);
  if (!parts.length) {
    const raw = new TextDecoder("latin1").decode(moovBytes);
    add(raw.match(/\b(?:Lavf|Lavc)\d+\.\d+\.\d+(?: lib[a-z0-9_]+)?/)?.[0]);
  }
  return parts.length ? parts.join(" + ") : null;
}

export function buildMethod(signature, encoder) {
  if (signature) return signature;
  return encoder && /\bLav[a-z]*\d/i.test(encoder) ? "Other" : null;
}

export async function inspectMp4(url, opts = {}) {
  const src = new Source(url, opts.signal, opts.maxFullBytes, opts.headers);
  await src.read(0, HEAD_BYTES);

  let offset = 0;
  let moovBytes = null;
  for (let i = 0; i < 32; i++) {
    const hdr = await src.read(offset, 16);
    if (hdr.length < 8) break;
    const dv = new DataView(hdr.buffer, hdr.byteOffset, hdr.byteLength);
    let size = dv.getUint32(0);
    const type = fourcc(dv, 4);
    if (size === 1 && hdr.length >= 16) size = dv.getUint32(8) * 4294967296 + dv.getUint32(12);
    if (type === "moov") {
      const want = size === 0 ? 64 * 1024 * 1024 : size;
      moovBytes = await src.read(offset, want);
      break;
    }
    if (size < 8) break;
    offset += size;
    if (src.total !== null && offset >= src.total) break;
  }
  if (!moovBytes) throw new Error("Atom moov not found (not an MP4 or incomplete file).");

  const d = new DataView(moovBytes.buffer, moovBytes.byteOffset, moovBytes.byteLength);
  const moov = boxes(d, 0, d.byteLength).find((b) => b.type === "moov");
  if (!moov) throw new Error("Invalid MP4 structure.");

  const info = {
    width: null, height: null, durationSeconds: null, durationUnknown: false, fps: null, videoBitrate: null,
    fileSize: src.total, codec: null, hdr: null, isHdr: null, hdrNote: null,
    signature: null, encoder: null, method: null, tags: {}
  };
  let compressor = null;
  let firstSample = null;

  const mvhd = child(d, moov, "mvhd");
  if (mvhd) {
    const v1 = d.getUint8(mvhd.body) === 1;
    const timescale = v1 ? d.getUint32(mvhd.body + 20) : d.getUint32(mvhd.body + 12);
    const hi = v1 ? d.getUint32(mvhd.body + 24) : 0;
    const lo = v1 ? d.getUint32(mvhd.body + 28) : d.getUint32(mvhd.body + 16);
    const unknownMarker = v1 ? hi === 0xffffffff && lo === 0xffffffff : lo === 0xffffffff;
    const seconds = timescale ? (hi * 4294967296 + lo) / timescale : 0;
    if (unknownMarker || seconds >= 86400) info.durationUnknown = true;
    else if (seconds > 0) info.durationSeconds = Math.round(seconds * 100) / 100;
  }

  for (const trak of boxes(d, moov.body, moov.end).filter((b) => b.type === "trak")) {
    const mdia = child(d, trak, "mdia");
    const hdlr = mdia && child(d, mdia, "hdlr");
    if (!mdia || !hdlr || fourcc(d, hdlr.body + 8) !== "vide") continue;
    const v = parseVideoTrack(d, mdia);
    Object.assign(info, {
      width: v.width, height: v.height, fps: v.fps, videoBitrate: v.bitrate,
      codec: v.codec, hdr: v.hdr, hdrNote: v.hdrNote
    });
    compressor = v.compressor;
    firstSample = v.firstSample;
    if (!info.durationSeconds && v.mediaSeconds) info.durationSeconds = Math.round(v.mediaSeconds * 100) / 100;

    const tkhd = child(d, trak, "tkhd");
    if (tkhd && info.width && info.height) {
      const off = tkhd.body + 4 + (d.getUint8(tkhd.body) === 1 ? 48 : 36);
      const a = d.getInt32(off), dd = d.getInt32(off + 16);
      if (a === 0 && dd === 0) [info.width, info.height] = [info.height, info.width];
    }
    break;
  }

  if (info.hdr === "HDR10") {
    let plus = null;
    if (firstSample?.hevc) {
      try { plus = await readHdr10Plus(src, firstSample); }
      catch (err) { if (err?.name === "AbortError") throw err; }
    }
    if (plus) info.hdr = "HDR10+";
    else if (plus === null) info.hdrNote = "HDR10+ could not be verified (first frame unreadable or not HEVC); shown as HDR10.";
  }
  if (info.hdr) info.isHdr = info.hdr !== "False";

  const allTags = [];
  info.tags = parseTags(d, moov, allTags);
  info.signature = detectSignature(allTags, moovBytes);
  info.encoder = detectEncoder(info.tags, compressor, moovBytes);
  info.method = buildMethod(info.signature, info.encoder);
  return info;
}
