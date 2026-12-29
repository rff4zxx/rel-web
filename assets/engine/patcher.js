/* TikTok Enhancer by HIDZZ Method - MP4 patcher */
const ContainerUtils = (() => {
  "use strict";
  const structuralError = (code, message) => Object.assign(new Error(message), { code });
  const bad = (message) => { throw structuralError("invalid-box", message); };
  const asBytes = (x) => {
    if (x instanceof Uint8Array) return x;
    if (x instanceof ArrayBuffer) return new Uint8Array(x);
    if (ArrayBuffer.isView(x)) return new Uint8Array(x.buffer, x.byteOffset, x.byteLength);
    throw structuralError("invalid-input", "Buffer video tidak valid.");
  };
  const viewOf = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);
  const typeAt = (b, p) => String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3]);
  function scanBoxes(bytes, view, start, end, strict) {
    const list = [];
    let pos = start;
    while (pos + 8 <= end) {
      let size = view.getUint32(pos, false), header = 8;
      if (size === 1 && pos + 16 <= end) { size = Number(view.getBigUint64(pos + 8, false)); header = 16; }
      else if (size === 0) size = end - pos;
      if (size < header || pos + size > end) {
        if (strict && !(size === 0 && end - pos < 8)) bad("Box rusak atau terpotong.");
        break;
      }
      list.push({ type: typeAt(bytes, pos + 4), start: pos, body: pos + header, end: pos + size });
      pos += size;
    }
    return list;
  }
  const topBoxes = (b, v, strict) => scanBoxes(b, v, 0, b.length, strict);
  const childBoxes = (b, v, box, strict) => scanBoxes(b, v, box.body, box.end, strict);
  const findBox = (list, type) => list.find((x) => x.type === type) || null;
  const descend = (b, v, box, path) => {
    for (const type of path) {
      if (!box) return null;
      box = findBox(childBoxes(b, v, box, false), type);
    }
    return box;
  };
  const trackHandler = (b, v, trak) => {
    const hdlr = descend(b, v, trak, ["mdia", "hdlr"]);
    return hdlr && hdlr.body + 12 <= hdlr.end ? typeAt(b, hdlr.body + 8) : "";
  };
  const sampleEntry = (b, v, trak) => {
    const stsd = descend(b, v, trak, ["mdia", "minf", "stbl", "stsd"]);
    return stsd ? scanBoxes(b, v, stsd.body + 8, stsd.end, false)[0] || null : null;
  };
  function sampleTable(bytes, view, trak) {
    const stbl = descend(bytes, view, trak, ["mdia", "minf", "stbl"]);
    const kids = stbl ? childBoxes(bytes, view, stbl, false) : [];
    const stsz = findBox(kids, "stsz"), stsc = findBox(kids, "stsc");
    const offsets = findBox(kids, "stco") || findBox(kids, "co64");
    if (!stsz || !stsc || !offsets) throw structuralError("missing-sample-table", "Tabel sample audio tidak lengkap.");
    const fixedSize = view.getUint32(stsz.body + 4, false);
    const sampleCount = view.getUint32(stsz.body + 8, false);
    const chunkCount = view.getUint32(offsets.body + 4, false);
    const runCount = view.getUint32(stsc.body + 4, false);
    const wide = offsets.type === "co64";
    if ((!fixedSize && stsz.body + 12 + sampleCount * 4 > stsz.end) ||
        offsets.body + 8 + chunkCount * (wide ? 8 : 4) > offsets.end ||
        stsc.body + 8 + runCount * 12 > stsc.end) bad("Tabel sample terpotong.");
    const runs = [];
    for (let i = 0; i < runCount; i++) {
      runs.push({
        first: view.getUint32(stsc.body + 8 + i * 12, false) - 1,
        perChunk: view.getUint32(stsc.body + 12 + i * 12, false)
      });
    }
    return { sampleCount, chunkCount, fixedSize, wide, runs, sizeBase: stsz.body + 12, offsetBase: offsets.body + 8 };
  }
  const sampleSizeAt = (view, t, i) => t.fixedSize || view.getUint32(t.sizeBase + i * 4, false);
  const chunkOffsetAt = (view, t, i) => t.wide
    ? Number(view.getBigUint64(t.offsetBase + i * 8, false))
    : view.getUint32(t.offsetBase + i * 4, false);
  /* callback(chunkIndex mulai 0, sample pertama, jumlah sample) */
  function eachChunk(view, t, total, callback) {
    let sample = 0, run = 0;
    for (let chunk = 0; chunk < t.chunkCount && sample < total; chunk++) {
      while (run + 1 < t.runs.length && chunk >= t.runs[run + 1].first) run++;
      const count = Math.min(t.runs[run] ? t.runs[run].perChunk : 0, total - sample);
      if (count) callback(chunk, sample, count);
      sample += count;
    }
  }
  function sampleSpans(view, t, from, to) {
    const spans = [];
    eachChunk(view, t, to, (chunk, first, count) => {
      let offset = chunkOffsetAt(view, t, chunk);
      for (let s = first; s < first + count; s++) {
        const size = sampleSizeAt(view, t, s);
        if (s >= from) spans.push({ offset, size });
        offset += size;
      }
    });
    return spans;
  }
  const writeU32 = (b, p, v) => viewOf(b).setUint32(p, Number(v), false);
  const writeU64 = (b, p, v) => viewOf(b).setBigUint64(p, BigInt(v), false);
  const writeType = (b, p, type) => { for (let i = 0; i < 4; i++) b[p + i] = type.charCodeAt(i); };
  return {
    structuralError, asBytes, viewOf, typeAt, scanBoxes, topBoxes, childBoxes, findBox,
    trackHandler, sampleEntry, sampleTable, sampleSizeAt, chunkOffsetAt, eachChunk, sampleSpans,
    writeU32, writeU64, writeType
  };
})();

(() => {
  "use strict";

  const LEGACY_CONTAINER_TYPES = new Set(["moov", "trak", "mdia", "minf", "stbl", "edts", "dinf", "udta", "ilst"]);
  const LEGACY_ENCODER_TAG = "TikTok Enhancer by HIDZZ Method https://tiktok.com/@hidzz.kyy";
  const AUDIO_TAIL_PREFIX = Uint8Array.from([160, 152, 8, 0, 4, 0, 0]);
  const TAIL_SAMPLE_COUNT = 4;
  const RECOVERY_SAMPLE_COUNT = 4;
  const RECOVERY_PAYLOADS = {
    1: Uint8Array.from([0, 0, 32, 7]),
    2: Uint8Array.from([33, 16, 0, 0, 0, 28])
  };
  const LEGACY_UDTA_SIZE = 8 + (45 + (8 + (8 + (16 + LEGACY_ENCODER_TAG.length + 1))));
  const legacyFail = (failCode, failMessage) => {
    throw ContainerUtils.structuralError(failCode, failMessage);
  };
  function buildRecoveryFrame(sampleRateIndex, channelCount) {
    const bits = [];
    const pushBits = (bitValue, bitWidth) => {
      for (let b = bitWidth - 1; b >= 0; b--) {
        bits.push(bitValue >> b & 1);
      }
    };
    pushBits(5, 3);
    pushBits(0, 4);
    pushBits(1, 2);
    pushBits(sampleRateIndex, 4);
    pushBits(1, 4);
    pushBits(0, 4);
    pushBits(0, 4);
    pushBits(0, 2);
    pushBits(0, 3);
    pushBits(0, 4);
    pushBits(0, 1);
    pushBits(0, 1);
    pushBits(0, 1);
    pushBits(channelCount === 2 ? 1 : 0, 1);
    pushBits(0, 4);
    while (bits.length % 8) {
      bits.push(0);
    }
    pushBits(0, 8);
    pushBits(channelCount === 2 ? 1 : 0, 3);
    pushBits(0, 4);
    const payload = RECOVERY_PAYLOADS[channelCount];
    for (let q = 7; q < payload.length * 8; q++) {
      bits.push(payload[q >> 3] >> 7 - (q & 7) & 1);
    }
    const frameBytes = new Uint8Array(Math.ceil(bits.length / 8));
    bits.forEach((bit, bitIndex) => {
      if (bit) {
        frameBytes[bitIndex >> 3] |= 1 << 7 - (bitIndex & 7);
      }
    });
    return frameBytes;
  }
  function legacyReadAacConfig(aacBytes, aacView, aacTrak) {
    const mp4aEntry = ContainerUtils.sampleEntry(aacBytes, aacView, aacTrak);
    if (!mp4aEntry || mp4aEntry.type !== "mp4a") {
      return null;
    }
    let esdsBox = null;
    for (const skip of [28, 36, 52]) {
      if (mp4aEntry.body + skip >= mp4aEntry.end) {
        break;
      }
      const found = ContainerUtils.scanBoxes(aacBytes, aacView, mp4aEntry.body + skip, mp4aEntry.end, false).find(inner => inner.type === "esds");
      if (found) {
        esdsBox = found;
        break;
      }
    }
    if (!esdsBox) {
      return null;
    }
    let ptr = esdsBox.body + 4;
    const readDescriptorLength = () => {
      let descLength = 0;
      for (let r = 0; r < 4 && ptr < esdsBox.end; r++) {
        const lengthByte = aacBytes[ptr++];
        descLength = descLength << 7 | lengthByte & 127;
        if (!(lengthByte & 128)) {
          break;
        }
      }
      return descLength;
    };
    if (ptr >= esdsBox.end || aacBytes[ptr++] !== 3) {
      return null;
    }
    readDescriptorLength();
    if (ptr + 3 > esdsBox.end) {
      return null;
    }
    ptr += 2;
    const esFlags = aacBytes[ptr++];
    if (esFlags & 128) {
      ptr += 2;
    }
    if (esFlags & 64) {
      ptr += 1 + (ptr < esdsBox.end ? aacBytes[ptr] : 0);
    }
    if (esFlags & 32) {
      ptr += 2;
    }
    if (ptr >= esdsBox.end || aacBytes[ptr++] !== 4) {
      return null;
    }
    readDescriptorLength();
    if (ptr + 13 > esdsBox.end) {
      return null;
    }
    ptr += 13;
    if (ptr >= esdsBox.end || aacBytes[ptr++] !== 5) {
      return null;
    }
    const configLength = readDescriptorLength();
    if (configLength < 2 || ptr + 2 > esdsBox.end) {
      return null;
    }
    let bitPos = ptr * 8;
    const readBits = bitTotal => {
      let acc = 0;
      for (let u = 0; u < bitTotal; u++, bitPos++) {
        acc = acc << 1 | aacBytes[bitPos >> 3] >> 7 - (bitPos & 7) & 1;
      }
      return acc;
    };
    let audioObjectType = readBits(5);
    if (audioObjectType === 31) {
      audioObjectType = 32 + readBits(6);
    }
    const freqIndex = readBits(4);
    if (freqIndex === 15) {
      return null;
    }
    const channelConfig = readBits(4);
    return {
      objectType: audioObjectType,
      sfIndex: freqIndex,
      channels: channelConfig
    };
  }
  function legacyPrepare(legacyInput) {
    const bytes = ContainerUtils.asBytes(legacyInput);
    const view = ContainerUtils.viewOf(bytes);
    const topLevel = ContainerUtils.topBoxes(bytes, view, true);
    const ftypBox = ContainerUtils.findBox(topLevel, "ftyp");
    const moovBox = ContainerUtils.findBox(topLevel, "moov");
    const mdatBoxes = topLevel.filter(mdatCandidate => mdatCandidate.type === "mdat");
    if (!ftypBox) {
      legacyFail("missing-ftyp", "Container has no ftyp box.");
    }
    if (!moovBox) {
      legacyFail("missing-moov", "Container has no moov box.");
    }
    if (topLevel.some(fragBox => fragBox.type === "moof" || fragBox.type === "sidx" || fragBox.type === "mfra")) {
      legacyFail("fragmented", "Fragmented MP4 needs a remux before container preparation.");
    }
    if (mdatBoxes.length === 0) {
      legacyFail("missing-mdat", "Container has no mdat box.");
    }
    if (mdatBoxes.length > 1) {
      legacyFail("multiple-mdat", "Container has more than one mdat box.");
    }
    const mdatBox = mdatBoxes[0];
    function buildTree(sourceBox) {
      const node = {
        ...sourceBox,
        kids: null,
        plan: null,
        outSize: 0
      };
      if (LEGACY_CONTAINER_TYPES.has(sourceBox.type)) {
        node.kids = ContainerUtils.childBoxes(bytes, view, sourceBox, true).map(buildTree);
      }
      return node;
    }
    const childOf = (parentNode, childType) => parentNode && parentNode.kids ? parentNode.kids.find(kid => kid.type === childType) || null : null;
    const handlerOf = trakNode => {
      const hdlrNode = childOf(childOf(trakNode, "mdia"), "hdlr");
      if (!hdlrNode) {
        return "";
      }
      if (hdlrNode.body + 12 > hdlrNode.end) {
        legacyFail("invalid-box", "Truncated hdlr box.");
      }
      return ContainerUtils.typeAt(bytes, hdlrNode.body + 8);
    };
    const moovTree = buildTree(moovBox);
    const traks = moovTree.kids.filter(moovKid => moovKid.type === "trak");
    const mvhdNode = childOf(moovTree, "mvhd");
    if (!mvhdNode) {
      legacyFail("missing-mvhd", "moov has no mvhd box.");
    }
    const mvhdIs64 = bytes[mvhdNode.body] === 1;
    if (mvhdNode.body + (mvhdIs64 ? 36 : 20) > mvhdNode.end) {
      legacyFail("invalid-box", "Truncated mvhd box.");
    }
    const movieTimescale = view.getUint32(mvhdNode.body + (mvhdIs64 ? 20 : 12), false);
    if (!movieTimescale) {
      legacyFail("invalid-box", "mvhd timescale is zero.");
    }
    let videoIndex = -1;
    let audioIndex = -1;
    traks.forEach((trakEntry, trakNo) => {
      const handlerKind = handlerOf(trakEntry);
      if (handlerKind === "vide" && videoIndex < 0) {
        videoIndex = trakNo;
      }
      if (handlerKind === "soun" && audioIndex < 0) {
        audioIndex = trakNo;
      }
    });
    if (videoIndex < 0) {
      legacyFail("missing-video", "Container has no video track.");
    }
    let tailCount = 0;
    let tailPlan = null;
    let audioTable = null;
    if (audioIndex >= 0) {
      audioTable = ContainerUtils.sampleTable(bytes, view, traks[audioIndex]);
      tailCount = Math.min(TAIL_SAMPLE_COUNT, audioTable.sampleCount);
      if (tailCount > 0) {
        const tailStart = audioTable.sampleCount - tailCount;
        const tailSamples = [];
        const chunkRelative = new Map();
        let firstTailChunk = -1;
        let tailPayload = 0;
        ContainerUtils.eachChunk(view, audioTable, audioTable.sampleCount, (chunkNo, firstSample, chunkSamples) => {
          if (firstSample + chunkSamples <= tailStart) {
            return;
          }
          if (firstTailChunk < 0) {
            firstTailChunk = chunkNo;
          }
          chunkRelative.set(chunkNo, tailPayload);
          let samplePos = ContainerUtils.chunkOffsetAt(view, audioTable, chunkNo);
          for (let v = 0; v < chunkSamples; v++) {
            const sampleNo = firstSample + v;
            const sampleSize = ContainerUtils.sampleSizeAt(view, audioTable, sampleNo);
            if (samplePos < mdatBox.body || samplePos + sampleSize > mdatBox.end) {
              legacyFail("sample-out-of-range", "An audio tail sample points outside the media data.");
            }
            const isTailSample = sampleNo >= tailStart;
            tailSamples.push({
              offset: samplePos,
              size: sampleSize,
              isTail: isTailSample
            });
            tailPayload += sampleSize + (isTailSample ? AUDIO_TAIL_PREFIX.length : 0);
            samplePos += sampleSize;
          }
        });
        if (firstTailChunk < 0 || tailSamples.length === 0) {
          legacyFail("invalid-sample-table", "Audio chunk table does not cover the final samples.");
        }
        tailPlan = {
          firstChunk: firstTailChunk,
          chunkRel: chunkRelative,
          samples: tailSamples,
          payload: tailPayload
        };
      }
    }
    let recovery = null;
    if (audioIndex >= 0 && tailPlan && tailCount > 0) {
      const audioTrak = traks[audioIndex];
      const aac = legacyReadAacConfig(bytes, view, audioTrak);
      const mdiaNode = childOf(audioTrak, "mdia");
      const mdhdNode = childOf(mdiaNode, "mdhd");
      const tkhdNode = childOf(audioTrak, "tkhd");
      const stblNode = childOf(childOf(mdiaNode, "minf"), "stbl");
      const sttsNode = childOf(stblNode, "stts");
      const stscNode = childOf(stblNode, "stsc");
      if (aac && aac.objectType === 2 && aac.sfIndex <= 11 && (aac.channels === 1 || aac.channels === 2) && mdhdNode && tkhdNode && sttsNode && stscNode && sttsNode.body + 8 <= sttsNode.end && stscNode.body + 8 <= stscNode.end) {
        const sttsCount = view.getUint32(sttsNode.body + 4, false);
        const stscCount = view.getUint32(stscNode.body + 4, false);
        const mdhdIs64 = bytes[mdhdNode.body] === 1;
        const tkhdIs64 = bytes[tkhdNode.body] === 1;
        if (sttsCount > 0 && sttsNode.body + 8 + sttsCount * 8 <= sttsNode.end && stscCount > 0 && stscNode.body + 8 + stscCount * 12 <= stscNode.end && mdhdNode.body + (mdhdIs64 ? 32 : 20) <= mdhdNode.end && tkhdNode.body + (tkhdIs64 ? 36 : 24) <= tkhdNode.end) {
          const lastDelta = view.getUint32(sttsNode.body + 8 + (sttsCount - 1) * 8 + 4, false);
          const mediaTimescale = view.getUint32(mdhdNode.body + (mdhdIs64 ? 20 : 12), false);
          if (lastDelta > 0 && mediaTimescale > 0) {
            const silentFrame = buildRecoveryFrame(aac.sfIndex, aac.channels);
            const addedMediaTime = RECOVERY_SAMPLE_COUNT * lastDelta;
            const addedMovieTime = Math.round(addedMediaTime * movieTimescale / mediaTimescale);
            const trackDuration = tkhdIs64 ? Number(view.getBigUint64(tkhdNode.body + 28, false)) : view.getUint32(tkhdNode.body + 20, false);
            const movieDuration = mvhdIs64 ? Number(view.getBigUint64(mvhdNode.body + 24, false)) : view.getUint32(mvhdNode.body + 16, false);
            recovery = {
              frame: silentFrame,
              bytes: silentFrame.length * RECOVERY_SAMPLE_COUNT,
              addMedia: addedMediaTime,
              addMovie: addedMovieTime,
              lastDelta: lastDelta,
              mvhdDuration: trackDuration + addedMovieTime > movieDuration ? trackDuration + addedMovieTime : null
            };
          }
        }
      }
    }
    const offsetPairs = [];
    function planMoov(variant) {
      const tree = buildTree(moovBox);
      if (variant === "real" && recovery && recovery.mvhdDuration !== null) {
        const treeMvhd = childOf(tree, "mvhd");
        if (treeMvhd) {
          treeMvhd.plan = {
            kind: "recovery-mvhd"
          };
        }
      }
      tree.kids = tree.kids.filter(topKid => topKid.type !== "udta" && topKid.type !== "meta");
      const treeTraks = tree.kids.filter(treeKid => treeKid.type === "trak");
      treeTraks.forEach((trakItem, trakIdx) => {
        if (trakIdx === videoIndex) {
          trakItem.kids = trakItem.kids.filter(trakKid => trakKid.type !== "udta");
        }
        const trakStbl = childOf(childOf(childOf(trakItem, "mdia"), "minf"), "stbl");
        const offsetNode = childOf(trakStbl, "stco") || childOf(trakStbl, "co64");
        if (!offsetNode) {
          legacyFail("missing-chunk-offsets", "A track has no chunk offset table (stco/co64).");
        }
        if (offsetNode.body + 8 > offsetNode.end) {
          legacyFail("invalid-sample-table", `Truncated ${offsetNode.type} box.`);
        }
        const offsetIs64 = offsetNode.type === "co64";
        const offsetCount = view.getUint32(offsetNode.body + 4, false);
        if (offsetCount > (offsetNode.end - offsetNode.body - 8) / (offsetIs64 ? 8 : 4)) {
          legacyFail("invalid-sample-table", `${offsetNode.type} entries run past the box.`);
        }
        const entriesStart = offsetNode.body + 8;
        for (let e = 0; e < offsetCount; e++) {
          const chunkOffset = offsetIs64 ? Number(view.getBigUint64(entriesStart + e * 8, false)) : view.getUint32(entriesStart + e * 4, false);
          if (chunkOffset < mdatBox.body || chunkOffset >= mdatBox.end) {
            legacyFail("sample-out-of-range", "A chunk offset points outside the media data.");
          }
        }
        const addsChunk = variant === "real" && trakIdx === audioIndex && recovery !== null;
        offsetNode.plan = {
          kind: "chunks",
          count: addsChunk ? offsetCount + 1 : offsetCount,
          sourceCount: offsetCount,
          width: offsetIs64 ? 8 : 4,
          sourceWide: offsetIs64,
          isAudio: trakIdx === audioIndex,
          variant: variant
        };
        if (variant === "front") {
          offsetPairs.push({
            frontNode: offsetNode,
            realNode: null,
            count: offsetCount,
            isAudio: trakIdx === audioIndex
          });
        } else {
          offsetPairs[trakIdx].realNode = offsetNode;
        }
        if (variant === "real" && trakIdx === audioIndex && tailCount > 0) {
          const stszNode = childOf(trakStbl, "stsz");
          if (!stszNode) {
            legacyFail("missing-sample-table", "Audio track has no stsz box.");
          }
          stszNode.plan = {
            kind: "tail-sizes"
          };
          if (recovery) {
            const sttsPlanNode = childOf(trakStbl, "stts");
            const stscPlanNode = childOf(trakStbl, "stsc");
            if (sttsPlanNode) {
              sttsPlanNode.plan = {
                kind: "recovery-stts"
              };
            }
            if (stscPlanNode) {
              stscPlanNode.plan = {
                kind: "recovery-stsc"
              };
            }
            const mdhdPlanNode = childOf(childOf(trakItem, "mdia"), "mdhd");
            if (mdhdPlanNode) {
              mdhdPlanNode.plan = {
                kind: "recovery-mdhd"
              };
            }
            const tkhdPlanNode = childOf(trakItem, "tkhd");
            if (tkhdPlanNode) {
              tkhdPlanNode.plan = {
                kind: "recovery-tkhd"
              };
            }
            const elstNode = childOf(childOf(trakItem, "edts"), "elst");
            if (elstNode) {
              elstNode.plan = {
                kind: "recovery-elst"
              };
            }
          }
        }
      });
      return {
        moov: tree,
        videoTrak: treeTraks[videoIndex]
      };
    }
    const frontMoov = planMoov("front");
    const realMoov = planMoov("real");
    function legacyMeasure(measured, measureVariant) {
      if (measured.kids) {
        let total = 8;
        for (const measuredKid of measured.kids) {
          total += legacyMeasure(measuredKid, measureVariant);
        }
        if (measureVariant === "front" && measured === frontMoov.moov) {
          total += LEGACY_UDTA_SIZE;
        }
        if (measureVariant === "real" && measured === realMoov.videoTrak) {
          total += LEGACY_UDTA_SIZE;
        }
        measured.outSize = total;
      } else if (measured.plan && measured.plan.kind === "chunks") {
        measured.outSize = 16 + measured.plan.count * measured.plan.width;
      } else if (measured.plan && measured.plan.kind === "tail-sizes") {
        measured.outSize = 20 + (audioTable.sampleCount + (recovery ? RECOVERY_SAMPLE_COUNT : 0)) * 4;
      } else if (measured.plan && measured.plan.kind === "recovery-stsc") {
        measured.outSize = measured.end - measured.start + 12;
      } else {
        measured.outSize = measured.end - measured.start;
      }
      return measured.outSize;
    }
    const ftypSize = ftypBox.end - ftypBox.start;
    const mediaLength = mdatBox.end - mdatBox.body;
    const mdatHeaderSize = 8 + mediaLength <= 0xFFFFFFFF ? 8 : 16;
    const secondPayload = (tailPlan ? tailPlan.payload : 0) + (recovery ? recovery.bytes : 0);
    const secondHeaderSize = 8 + secondPayload <= 0xFFFFFFFF ? 8 : 16;
    let frontSize = 0;
    let realSize = 0;
    let newMediaStart = 0;
    let offsetShift = 0;
    let secondDataStart = 0;
    while (true) {
      frontSize = legacyMeasure(frontMoov.moov, "front");
      realSize = legacyMeasure(realMoov.moov, "real");
      newMediaStart = ftypSize + frontSize + 8 + mdatHeaderSize;
      offsetShift = newMediaStart - mdatBox.body;
      secondDataStart = newMediaStart + mediaLength + secondHeaderSize;
      let widened = false;
      for (const pair of offsetPairs) {
        if (pair.frontNode.plan.width !== 4) {
          continue;
        }
        const pairEntries = pair.frontNode.body + 8;
        let needs64 = false;
        for (let g = 0; g < pair.count && !needs64; g++) {
          if (view.getUint32(pairEntries + g * 4, false) + offsetShift > 0xFFFFFFFF) {
            needs64 = true;
          } else if (pair.isAudio && tailPlan && tailPlan.chunkRel.has(g) && secondDataStart + tailPlan.chunkRel.get(g) > 0xFFFFFFFF) {
            needs64 = true;
          } else if (pair.isAudio && recovery && secondDataStart + tailPlan.payload > 0xFFFFFFFF) {
            needs64 = true;
          }
        }
        if (needs64) {
          pair.frontNode.plan.width = 8;
          pair.realNode.plan.width = 8;
          widened = true;
        }
      }
      if (!widened) {
        break;
      }
    }
    legacyMeasure(frontMoov.moov, "front");
    legacyMeasure(realMoov.moov, "real");
    const legacyOutputSize = ftypSize + frontSize + 8 + mdatHeaderSize + mediaLength + secondHeaderSize + secondPayload + realSize;
    const out = new Uint8Array(legacyOutputSize);
    out.set(bytes.subarray(ftypBox.start, ftypBox.end), 0);
    function writeLegacyUdta(udtaPos, manufacturer) {
      const putHeader = (headerPos, headerLength, headerType) => {
        ContainerUtils.writeU32(out, headerPos, headerLength);
        if (Array.isArray(headerType)) {
          out.set(headerType, headerPos + 4);
        } else {
          ContainerUtils.writeType(out, headerPos + 4, headerType);
        }
      };
      const dataSize = 16 + LEGACY_ENCODER_TAG.length + 1;
      const toolSize = 8 + dataSize;
      const ilstSize = 8 + toolSize;
      const metaSize = 45 + ilstSize;
      putHeader(udtaPos, 8 + metaSize, "udta");
      putHeader(udtaPos + 8, metaSize, "meta");
      putHeader(udtaPos + 20, 33, "hdlr");
      ContainerUtils.writeType(out, udtaPos + 20 + 16, "mdir");
      if (manufacturer) {
        ContainerUtils.writeType(out, udtaPos + 20 + 20, manufacturer);
      }
      const ilstPos = udtaPos + 20 + 33;
      putHeader(ilstPos, ilstSize, "ilst");
      putHeader(ilstPos + 8, toolSize, [169, 116, 111, 111]);
      const dataPos = ilstPos + 16;
      putHeader(dataPos, dataSize, "data");
      ContainerUtils.writeU32(out, dataPos + 8, 1);
      for (let h = 0; h < LEGACY_ENCODER_TAG.length; h++) {
        out[dataPos + 16 + h] = LEGACY_ENCODER_TAG.charCodeAt(h);
      }
      return udtaPos + LEGACY_UDTA_SIZE;
    }
    function legacyWrite(item, pos, writeVariant) {
      if (item.kids) {
        ContainerUtils.writeU32(out, pos, item.outSize);
        out.set(bytes.subarray(item.start + 4, item.start + 8), pos + 4);
        let childPos = pos + 8;
        for (const subNode of item.kids) {
          childPos = legacyWrite(subNode, childPos, writeVariant);
        }
        if (writeVariant === "real" && item === realMoov.videoTrak) {
          childPos = writeLegacyUdta(childPos, null);
        }
        return childPos;
      }
      const plan = item.plan;
      if (plan && plan.kind === "chunks") {
        ContainerUtils.writeU32(out, pos, item.outSize);
        ContainerUtils.writeType(out, pos + 4, plan.width === 8 ? "co64" : "stco");
        out.set(bytes.subarray(item.body, item.body + 4), pos + 8);
        ContainerUtils.writeU32(out, pos + 12, plan.count);
        const oldEntries = item.body + 8;
        let entryPos = pos + 16;
        for (let idx = 0; idx < plan.count; idx++, entryPos += plan.width) {
          let newOffset;
          if (writeVariant === "real" && plan.isAudio && recovery && idx === plan.sourceCount) {
            newOffset = secondDataStart + tailPlan.payload;
          } else if (writeVariant === "real" && plan.isAudio && tailPlan && tailPlan.chunkRel.has(idx)) {
            newOffset = secondDataStart + tailPlan.chunkRel.get(idx);
          } else if (plan.sourceWide) {
            newOffset = Number(view.getBigUint64(oldEntries + idx * 8, false)) + offsetShift;
          } else {
            newOffset = view.getUint32(oldEntries + idx * 4, false) + offsetShift;
          }
          if (plan.width === 8) {
            ContainerUtils.writeU64(out, entryPos, newOffset);
          } else {
            ContainerUtils.writeU32(out, entryPos, newOffset);
          }
        }
        return pos + item.outSize;
      }
      if (plan && plan.kind === "tail-sizes") {
        ContainerUtils.writeU32(out, pos, item.outSize);
        ContainerUtils.writeType(out, pos + 4, "stsz");
        out.set(bytes.subarray(item.body, item.body + 4), pos + 8);
        ContainerUtils.writeU32(out, pos + 12, 0);
        const firstTailSample = audioTable.sampleCount - tailCount;
        const newSampleCount = audioTable.sampleCount + (recovery ? RECOVERY_SAMPLE_COUNT : 0);
        ContainerUtils.writeU32(out, pos + 16, newSampleCount);
        let sizePos = pos + 20;
        for (let y = 0; y < audioTable.sampleCount; y++, sizePos += 4) {
          const oldSize = ContainerUtils.sampleSizeAt(view, audioTable, y);
          ContainerUtils.writeU32(out, sizePos, y >= firstTailSample ? oldSize + AUDIO_TAIL_PREFIX.length : oldSize);
        }
        if (recovery) {
          for (let z = 0; z < RECOVERY_SAMPLE_COUNT; z++, sizePos += 4) {
            ContainerUtils.writeU32(out, sizePos, recovery.frame.length);
          }
        }
        return pos + item.outSize;
      }
      if (plan && plan.kind.startsWith("recovery-")) {
        out.set(bytes.subarray(item.start, item.end), pos);
        const bodyOut = pos + (item.body - item.start);
        const is64 = bytes[item.body] === 1;
        const addToField = (fieldOffset, delta) => {
          if (is64) {
            ContainerUtils.writeU64(out, bodyOut + fieldOffset, view.getBigUint64(item.body + fieldOffset, false) + BigInt(delta));
          } else {
            ContainerUtils.writeU32(out, bodyOut + fieldOffset, view.getUint32(item.body + fieldOffset, false) + delta);
          }
        };
        if (plan.kind === "recovery-stts") {
          const entryTotal = view.getUint32(item.body + 4, false);
          const lastCountPos = bodyOut + 8 + (entryTotal - 1) * 8;
          ContainerUtils.writeU32(out, lastCountPos, view.getUint32(item.body + 8 + (entryTotal - 1) * 8, false) + RECOVERY_SAMPLE_COUNT);
        } else if (plan.kind === "recovery-stsc") {
          const oldRuns = view.getUint32(item.body + 4, false);
          ContainerUtils.writeU32(out, bodyOut + 4, oldRuns + 1);
          const appendPos = pos + (item.end - item.start);
          ContainerUtils.writeU32(out, appendPos, audioTable.chunkCount + 1);
          ContainerUtils.writeU32(out, appendPos + 4, RECOVERY_SAMPLE_COUNT);
          ContainerUtils.writeU32(out, appendPos + 8, view.getUint32(item.body + 8 + (oldRuns - 1) * 12 + 8, false));
          ContainerUtils.writeU32(out, pos, item.outSize);
        } else if (plan.kind === "recovery-mdhd") {
          addToField(is64 ? 24 : 16, recovery.addMedia);
        } else if (plan.kind === "recovery-tkhd") {
          addToField(is64 ? 28 : 20, recovery.addMovie);
        } else if (plan.kind === "recovery-mvhd") {
          if (is64) {
            ContainerUtils.writeU64(out, bodyOut + 24, recovery.mvhdDuration);
          } else {
            ContainerUtils.writeU32(out, bodyOut + 16, recovery.mvhdDuration);
          }
        } else if (plan.kind === "recovery-elst") {
          const editCount = view.getUint32(item.body + 4, false);
          const editSize = is64 ? 20 : 12;
          for (let editIdx = editCount - 1; editIdx >= 0; editIdx--) {
            const editPos = item.body + 8 + editIdx * editSize;
            if (editPos + editSize > item.end) {
              break;
            }
            const mediaTimeValue = is64 ? view.getBigInt64(editPos + 8, false) : BigInt(view.getInt32(editPos + 4, false));
            const mediaRate = view.getInt16(editPos + (is64 ? 16 : 8), false);
            if (mediaTimeValue >= 0n && mediaRate === 1) {
              const durationPos = bodyOut + 8 + editIdx * editSize;
              if (is64) {
                ContainerUtils.writeU64(out, durationPos, view.getBigUint64(editPos, false) + BigInt(recovery.addMovie));
              } else {
                ContainerUtils.writeU32(out, durationPos, view.getUint32(editPos, false) + recovery.addMovie);
              }
              break;
            }
          }
        }
        return pos + item.outSize;
      }
      out.set(bytes.subarray(item.start, item.end), pos);
      return pos + item.outSize;
    }
    let writeCursor = ftypSize;
    ContainerUtils.writeU32(out, writeCursor, frontSize);
    ContainerUtils.writeType(out, writeCursor + 4, "free");
    writeCursor += 8;
    for (const frontKid of frontMoov.moov.kids) {
      writeCursor = legacyWrite(frontKid, writeCursor, "front");
    }
    writeCursor = writeLegacyUdta(writeCursor, "appl");
    ContainerUtils.writeU32(out, writeCursor, 8);
    ContainerUtils.writeType(out, writeCursor + 4, "free");
    writeCursor += 8;
    const writeMdatHeader = (mdatPos, mdatHeader, mdatLength) => {
      if (mdatHeader === 8) {
        ContainerUtils.writeU32(out, mdatPos, 8 + mdatLength);
        ContainerUtils.writeType(out, mdatPos + 4, "mdat");
      } else {
        ContainerUtils.writeU32(out, mdatPos, 1);
        ContainerUtils.writeType(out, mdatPos + 4, "mdat");
        ContainerUtils.writeU64(out, mdatPos + 8, 16 + mdatLength);
      }
      return mdatPos + mdatHeader;
    };
    writeCursor = writeMdatHeader(writeCursor, mdatHeaderSize, mediaLength);
    out.set(bytes.subarray(mdatBox.body, mdatBox.end), writeCursor);
    writeCursor += mediaLength;
    writeCursor = writeMdatHeader(writeCursor, secondHeaderSize, secondPayload);
    if (tailPlan) {
      for (const tailSample of tailPlan.samples) {
        if (tailSample.isTail) {
          out.set(AUDIO_TAIL_PREFIX, writeCursor);
          writeCursor += AUDIO_TAIL_PREFIX.length;
        }
        out.set(bytes.subarray(tailSample.offset, tailSample.offset + tailSample.size), writeCursor);
        writeCursor += tailSample.size;
      }
      if (recovery) {
        for (let f = 0; f < RECOVERY_SAMPLE_COUNT; f++) {
          out.set(recovery.frame, writeCursor);
          writeCursor += recovery.frame.length;
        }
      }
    }
    writeCursor = legacyWrite(realMoov.moov, writeCursor, "real");
    return {
      bytes: out,
      report: {
        layout: "ftyp-free-free-mdat-mdat-moov",
        moovBeforeMdat: false,
        movieTimescale: movieTimescale,
        audioTailRelocated: tailCount,
        audioTailPrefixBytes: AUDIO_TAIL_PREFIX.length,
        audioRecoverySamples: recovery ? RECOVERY_SAMPLE_COUNT : 0,
        audioRecoveryFrameBytes: recovery ? recovery.frame.length : 0,
        frontFreeBytes: frontSize,
        secondMdatBytes: secondHeaderSize + secondPayload,
        chunkOffsetShift: offsetShift,
        inputBytes: bytes.byteLength,
        outputBytes: out.byteLength
      }
    };
  }
  globalThis.__LegacyFastStart = {
    prepare: legacyPrepare
  };
})();
(() => {
  "use strict";

  const legacyEngine = globalThis.__LegacyFastStart;
  const CONTAINER_TYPES = new Set(["moov", "trak", "mdia", "minf", "stbl", "edts", "dinf", "udta", "ilst"]);
  const ENCODER_TAG = "TikTok Enhancer by HIDZZ Method https://tiktok.com/@hidzz.kyy";
  const UDTA_SIZE = 8 + (45 + (8 + (8 + (16 + ENCODER_TAG.length))));
  const SILENT_AAC_SAMPLE = Uint8Array.from([33, 16, 4, 96, 140, 28]);
  const SILENT_SAMPLE_COUNT = 17;
  const PCE_SAMPLE_COUNT = 8;
  function buildPceConfig(pceRateIndex) {
    const config = Uint8Array.from([17, 128, 4, 192, 64, 0, 32, 0]);
    const patchBits = (bitStart, patchWidth, patchValue) => {
      for (let a = 0; a < patchWidth; a++) {
        const absoluteBit = bitStart + a;
        const bitSet = patchValue >> patchWidth - 1 - a & 1;
        if (bitSet) {
          config[absoluteBit >> 3] |= 1 << 7 - (absoluteBit & 7);
        } else {
          config[absoluteBit >> 3] &= ~(1 << 7 - (absoluteBit & 7));
        }
      }
    };
    patchBits(5, 4, pceRateIndex);
    patchBits(22, 4, pceRateIndex);
    return config;
  }
  const fail = (code, reason) => {
    throw ContainerUtils.structuralError(code, reason);
  };
  function readAacDetails(esBytes, esView, esTrak) {
    const entry = ContainerUtils.sampleEntry(esBytes, esView, esTrak);
    if (!entry || entry.type !== "mp4a") {
      return null;
    }
    let esds = null;
    for (const entrySkip of [28, 36, 52]) {
      if (entry.body + entrySkip >= entry.end) {
        break;
      }
      const esdsFound = ContainerUtils.scanBoxes(esBytes, esView, entry.body + entrySkip, entry.end, false).find(entryChild => entryChild.type === "esds");
      if (esdsFound) {
        esds = esdsFound;
        break;
      }
    }
    if (!esds) {
      return null;
    }
    let cursor = esds.body + 4;
    const readLength = () => {
      let lengthAcc = 0;
      for (let l = 0; l < 4 && cursor < esds.end; l++) {
        const nextByte = esBytes[cursor++];
        lengthAcc = lengthAcc << 7 | nextByte & 127;
        if (!(nextByte & 128)) {
          break;
        }
      }
      return lengthAcc;
    };
    if (cursor >= esds.end || esBytes[cursor++] !== 3) {
      return null;
    }
    readLength();
    if (cursor + 3 > esds.end) {
      return null;
    }
    const esId = esBytes[cursor] << 8 | esBytes[cursor + 1];
    cursor += 2;
    const streamFlags = esBytes[cursor++];
    if (streamFlags & 128) {
      cursor += 2;
    }
    if (streamFlags & 64) {
      cursor += 1 + (cursor < esds.end ? esBytes[cursor] : 0);
    }
    if (streamFlags & 32) {
      cursor += 2;
    }
    if (cursor >= esds.end || esBytes[cursor++] !== 4) {
      return null;
    }
    readLength();
    if (cursor + 13 > esds.end) {
      return null;
    }
    const objectTypeId = esBytes[cursor];
    const streamType = esBytes[cursor + 1];
    const bufferSize = esBytes[cursor + 2] << 16 | esBytes[cursor + 3] << 8 | esBytes[cursor + 4];
    const maxBitrate = esView.getUint32(cursor + 5, false);
    const avgBitrate = esView.getUint32(cursor + 9, false);
    cursor += 13;
    if (cursor >= esds.end || esBytes[cursor++] !== 5) {
      return null;
    }
    const ascLength = readLength();
    if (ascLength < 2 || cursor + 2 > esds.end) {
      return null;
    }
    let ascBit = cursor * 8;
    const takeBits = takeCount => {
      let takeAcc = 0;
      for (let d = 0; d < takeCount; d++, ascBit++) {
        takeAcc = takeAcc << 1 | esBytes[ascBit >> 3] >> 7 - (ascBit & 7) & 1;
      }
      return takeAcc;
    };
    let objectType = takeBits(5);
    if (objectType === 31) {
      objectType = 32 + takeBits(6);
    }
    const sfIndex = takeBits(4);
    if (sfIndex === 15) {
      return null;
    }
    const channels = takeBits(4);
    return {
      entry: entry,
      esds: esds,
      esId: esId,
      objectTypeId: objectTypeId,
      streamType: streamType,
      bufferSize: bufferSize,
      maxBitrate: maxBitrate,
      avgBitrate: avgBitrate,
      objectType: objectType,
      sfIndex: sfIndex,
      channels: channels
    };
  }
  function buildPceSampleEntry(sourceFile, audioConfig) {
    const {
      entry: oldEntry,
      esds: oldEsds
    } = audioConfig;
    const descriptor = (tag, content) => {
      const desc = new Uint8Array(5 + content.length);
      desc[0] = tag;
      desc[1] = 128;
      desc[2] = 128;
      desc[3] = 128;
      desc[4] = content.length;
      desc.set(content, 5);
      return desc;
    };
    const slDescriptor = descriptor(6, Uint8Array.from([2]));
    const specificInfo = descriptor(5, buildPceConfig(audioConfig.sfIndex));
    const decoderBody = new Uint8Array(13 + specificInfo.length);
    decoderBody[0] = audioConfig.objectTypeId;
    decoderBody[1] = audioConfig.streamType;
    decoderBody[2] = audioConfig.bufferSize >> 16 & 255;
    decoderBody[3] = audioConfig.bufferSize >> 8 & 255;
    decoderBody[4] = audioConfig.bufferSize & 255;
    ContainerUtils.writeU32(decoderBody, 5, audioConfig.maxBitrate);
    ContainerUtils.writeU32(decoderBody, 9, audioConfig.avgBitrate);
    decoderBody.set(specificInfo, 13);
    const decoderConfig = descriptor(4, decoderBody);
    const esBody = new Uint8Array(3 + decoderConfig.length + slDescriptor.length);
    esBody[0] = audioConfig.esId >> 8 & 255;
    esBody[1] = audioConfig.esId & 255;
    esBody[2] = 0;
    esBody.set(decoderConfig, 3);
    esBody.set(slDescriptor, 3 + decoderConfig.length);
    const esDescriptor = descriptor(3, esBody);
    const newEsds = new Uint8Array(12 + esDescriptor.length);
    ContainerUtils.writeU32(newEsds, 0, newEsds.length);
    ContainerUtils.writeType(newEsds, 4, "esds");
    newEsds.set(esDescriptor, 12);
    const head = sourceFile.subarray(oldEntry.start, oldEsds.start);
    const tailPart = sourceFile.subarray(oldEsds.end, oldEntry.end);
    const newEntry = new Uint8Array(head.length + newEsds.length + tailPart.length);
    newEntry.set(head, 0);
    newEntry.set(newEsds, head.length);
    newEntry.set(tailPart, head.length + newEsds.length);
    ContainerUtils.writeU32(newEntry, 0, newEntry.length);
    return newEntry;
  }
  function prepareMultiAudio(multiInput) {
    const source = ContainerUtils.asBytes(multiInput);
    const sourceView = ContainerUtils.viewOf(source);
    const boxes = ContainerUtils.topBoxes(source, sourceView, true);
    const ftyp = ContainerUtils.findBox(boxes, "ftyp");
    const moov = ContainerUtils.findBox(boxes, "moov");
    const mdats = boxes.filter(mdatFilter => mdatFilter.type === "mdat");
    if (!ftyp || !moov) {
      fail("missing-box", "Container has no ftyp/moov box.");
    }
    if (boxes.some(anyBox => ["moof", "sidx", "mfra"].includes(anyBox.type))) {
      fail("fragmented", "Fragmented MP4 needs a remux before container preparation.");
    }
    if (mdats.length !== 1) {
      fail("multiple-mdat", "Container must have exactly one mdat box.");
    }
    const mdat = mdats[0];
    function toNode(rawBox) {
      const treeNode = {
        ...rawBox,
        kids: null,
        plan: null,
        outSize: 0,
        custom: null
      };
      if (CONTAINER_TYPES.has(rawBox.type)) {
        treeNode.kids = ContainerUtils.childBoxes(source, sourceView, rawBox, true).map(toNode);
      }
      return treeNode;
    }
    const cloneNode = original => ({
      ...original,
      kids: original.kids ? original.kids.map(cloneNode) : null,
      plan: null,
      custom: null,
      outSize: 0
    });
    const kidOf = (holder, kidType) => holder && holder.kids ? holder.kids.find(match => match.type === kidType) || null : null;
    const stblOf = anyTrak => kidOf(kidOf(kidOf(anyTrak, "mdia"), "minf"), "stbl");
    const sourceTree = toNode(moov);
    const mvhd = kidOf(sourceTree, "mvhd");
    if (!mvhd) {
      fail("missing-mvhd", "moov has no mvhd box.");
    }
    const mvhdWide = source[mvhd.body] === 1;
    const timescale = sourceView.getUint32(mvhd.body + (mvhdWide ? 20 : 12), false);
    const oldDuration = mvhdWide ? Number(sourceView.getBigUint64(mvhd.body + 24, false)) : sourceView.getUint32(mvhd.body + 16, false);
    if (!timescale) {
      fail("invalid-box", "mvhd timescale is zero.");
    }
    const trackNodes = sourceTree.kids.filter(moovEntry => moovEntry.type === "trak");
    let videoTrack = -1;
    let audioTrack = -1;
    let maxTrackId = 0;
    const trackIds = trackNodes.map(idTrak => {
      const idTkhd = kidOf(idTrak, "tkhd");
      const idWide = idTkhd && source[idTkhd.body] === 1;
      const trackId = idTkhd ? sourceView.getUint32(idTkhd.body + (idWide ? 20 : 12), false) : 0;
      if (trackId > maxTrackId) {
        maxTrackId = trackId;
      }
      return trackId;
    });
    const handlers = trackNodes.map(handlerTrak => ContainerUtils.trackHandler(source, sourceView, handlerTrak));
    handlers.forEach((handlerValue, handlerIndex) => {
      if (handlerValue === "vide" && videoTrack < 0) {
        videoTrack = handlerIndex;
      }
      if (handlerValue === "soun" && audioTrack < 0) {
        audioTrack = handlerIndex;
      }
    });
    if (videoTrack < 0) {
      fail("missing-video", "Container has no video track.");
    }
    if (audioTrack < 0) {
      fail("missing-audio", "Container has no audio track.");
    }
    if (handlers.length !== 2) {
      const layoutError = new Error(`Multi-audio layout needs exactly one video and one audio track (found ${handlers.join("/") || "none"}).`);
      layoutError.code = "unsupported-layout";
      throw layoutError;
    }
    const audioNode = trackNodes[audioTrack];
    const audioInfo = readAacDetails(source, sourceView, audioNode);
    if (!audioInfo || audioInfo.objectType !== 2 || audioInfo.channels !== 2) {
      const audioError = new Error("Multi-audio layout needs stereo AAC-LC audio.");
      audioError.code = "unsupported-audio";
      throw audioError;
    }
    const samples = ContainerUtils.sampleTable(source, sourceView, audioNode);
    if (samples.sampleCount < 1) {
      fail("invalid-sample-table", "Audio track has no samples.");
    }
    const audioSpans = ContainerUtils.sampleSpans(sourceView, samples, 0, samples.sampleCount);
    if (audioSpans.length !== samples.sampleCount) {
      fail("invalid-sample-table", "Audio chunk table does not cover all samples.");
    }
    let audioBytes = 0;
    for (const audioSpan of audioSpans) {
      if (audioSpan.offset < mdat.body || audioSpan.offset + audioSpan.size > mdat.end) {
        fail("sample-out-of-range", "An audio sample points outside the media data.");
      }
      audioBytes += audioSpan.size;
    }
    const videoStbl = stblOf(trackNodes[videoTrack]);
    const videoOffsets = videoStbl && (kidOf(videoStbl, "stco") || kidOf(videoStbl, "co64"));
    if (!videoOffsets) {
      fail("missing-chunk-offsets", "Video track has no chunk offset table (stco/co64).");
    }
    const videoChunkCount = sourceView.getUint32(videoOffsets.body + 4, false);
    const videoWide = videoOffsets.type === "co64";
    if (videoChunkCount > (videoOffsets.end - videoOffsets.body - 8) / (videoWide ? 8 : 4)) {
      fail("invalid-sample-table", "Video chunk entries run past the box.");
    }
    const readOffset = (offsetsBox, offsetsWide, offsetIndex) => offsetsWide ? Number(sourceView.getBigUint64(offsetsBox.body + 8 + offsetIndex * 8, false)) : sourceView.getUint32(offsetsBox.body + 8 + offsetIndex * 4, false);
    let splitOffset = mdat.end;
    let insertChunk = videoChunkCount + 1;
    if (videoChunkCount >= 25) {
      splitOffset = readOffset(videoOffsets, videoWide, 24);
      insertChunk = 25;
      if (splitOffset <= mdat.body || splitOffset >= mdat.end) {
        fail("sample-out-of-range", "Video chunk 25 points outside the media data.");
      }
    }
    const insertPoint = splitOffset - mdat.body;
    const audioStbl = stblOf(audioNode);
    const stts = kidOf(audioStbl, "stts");
    const stsc = kidOf(audioStbl, "stsc");
    const mdhd = kidOf(kidOf(audioNode, "mdia"), "mdhd");
    if (!stts || !stsc || !mdhd) {
      fail("missing-sample-table", "Audio track table is incomplete.");
    }
    const sttsEntries = sourceView.getUint32(stts.body + 4, false);
    if (sttsEntries < 1 || stts.body + 8 + sttsEntries * 8 > stts.end) {
      fail("invalid-sample-table", "Truncated stts box.");
    }
    const sampleDelta = sourceView.getUint32(stts.body + 8 + (sttsEntries - 1) * 8 + 4, false);
    const mdhdWide = source[mdhd.body] === 1;
    const audioTimescale = sourceView.getUint32(mdhd.body + (mdhdWide ? 20 : 12), false);
    const audioDuration = mdhdWide ? Number(sourceView.getBigUint64(mdhd.body + 24, false)) : sourceView.getUint32(mdhd.body + 16, false);
    if (!sampleDelta || !audioTimescale) {
      fail("invalid-sample-table", "Audio timing is unreadable.");
    }
    const extendedMediaDuration = audioDuration + SILENT_SAMPLE_COUNT * sampleDelta;
    const extendedMovieDuration = Math.round(extendedMediaDuration * timescale / audioTimescale);
    const finalDuration = Math.max(oldDuration, extendedMovieDuration);
    const secondAudioId = maxTrackId + 1;
    const cleanAudioId = maxTrackId + 2;
    const nextId = maxTrackId + 3;
    const pceEntry = buildPceSampleEntry(source, audioInfo);
    const allOffsetNodes = [];
    function planOffsets(planTrak, offsetMode) {
      const planStbl = stblOf(planTrak);
      const planNode = kidOf(planStbl, "stco") || kidOf(planStbl, "co64");
      if (!planNode) {
        fail("missing-chunk-offsets", "A track has no chunk offset table (stco/co64).");
      }
      const planWide = planNode.type === "co64";
      const planCount = sourceView.getUint32(planNode.body + 4, false);
      if (planCount > (planNode.end - planNode.body - 8) / (planWide ? 8 : 4)) {
        fail("invalid-sample-table", "Chunk entries run past the box.");
      }
      const outCount = offsetMode === "clean" ? 1 : offsetMode === "extended" ? planCount + SILENT_SAMPLE_COUNT : planCount;
      planNode.plan = {
        kind: "chunks",
        mode: offsetMode,
        count: outCount,
        sourceCount: planCount,
        width: planWide ? 8 : 4,
        sourceWide: planWide
      };
      allOffsetNodes.push(planNode);
      return planNode;
    }
    function planTrackHeader(headerTrak, newId) {
      const headerNode = kidOf(headerTrak, "tkhd");
      if (headerNode) {
        headerNode.plan = {
          kind: "tkhd",
          id: newId,
          duration: null
        };
      }
    }
    function buildExtendedAudio(withPce, extendedId) {
      const extendedTrak = cloneNode(audioNode);
      planTrackHeader(extendedTrak, extendedId);
      const extendedTkhd = kidOf(extendedTrak, "tkhd");
      if (extendedTkhd) {
        extendedTkhd.plan = {
          kind: "tkhd",
          id: extendedId === trackIds[audioTrack] ? null : extendedId,
          duration: extendedMovieDuration
        };
      }
      const mdia = kidOf(extendedTrak, "mdia");
      const mdhdClone = kidOf(mdia, "mdhd");
      if (mdhdClone) {
        mdhdClone.plan = {
          kind: "mdhd",
          duration: extendedMediaDuration
        };
      }
      let edts = kidOf(extendedTrak, "edts");
      if (!edts) {
        edts = {
          type: "edts",
          start: 0,
          body: 0,
          end: 0,
          kids: [],
          plan: null,
          custom: null,
          outSize: 0
        };
        extendedTrak.kids.splice(1, 0, edts);
      }
      const elst = new Uint8Array(28);
      ContainerUtils.writeU32(elst, 0, elst.length);
      ContainerUtils.writeType(elst, 4, "elst");
      ContainerUtils.writeU32(elst, 12, 1);
      ContainerUtils.writeU32(elst, 16, extendedMovieDuration);
      ContainerUtils.writeU32(elst, 20, 0);
      elst[24] = 0;
      elst[25] = 1;
      edts.kids = [{
        type: "elst",
        start: 0,
        body: 0,
        end: 0,
        kids: null,
        plan: null,
        custom: elst,
        outSize: 0
      }];
      const extendedStbl = stblOf(extendedTrak);
      const stsdClone = kidOf(extendedStbl, "stsd");
      if (stsdClone) {
        stsdClone.plan = {
          kind: "stsd",
          withPce: withPce
        };
      }
      const sttsClone = kidOf(extendedStbl, "stts");
      if (sttsClone) {
        sttsClone.plan = {
          kind: "stts-ext"
        };
      }
      const stscClone = kidOf(extendedStbl, "stsc");
      if (stscClone) {
        const runTotal = sourceView.getUint32(stscClone.body + 4, false);
        const lastRun = stscClone.body + 8 + (runTotal - 1) * 12;
        const lastRunIsSingle = runTotal > 0 && sourceView.getUint32(lastRun + 4, false) === 1 && sourceView.getUint32(lastRun + 8, false) === 1;
        stscClone.plan = {
          kind: "stsc-ext",
          withPce: withPce,
          extraEntries: lastRunIsSingle ? withPce ? 1 : 0 : 2
        };
      }
      const stszClone = kidOf(extendedStbl, "stsz");
      if (stszClone) {
        stszClone.plan = {
          kind: "stsz-ext"
        };
      }
      const sbgpClone = kidOf(extendedStbl, "sbgp");
      if (sbgpClone) {
        sbgpClone.plan = {
          kind: "sbgp-ext"
        };
      }
      planOffsets(extendedTrak, "extended");
      return extendedTrak;
    }
    function buildCleanAudio() {
      const cleanTrak = cloneNode(audioNode);
      planTrackHeader(cleanTrak, cleanAudioId);
      const cleanStbl = stblOf(cleanTrak);
      const cleanStsc = kidOf(cleanStbl, "stsc");
      if (cleanStsc) {
        const singleRun = new Uint8Array(28);
        ContainerUtils.writeU32(singleRun, 0, singleRun.length);
        ContainerUtils.writeType(singleRun, 4, "stsc");
        ContainerUtils.writeU32(singleRun, 12, 1);
        ContainerUtils.writeU32(singleRun, 16, 1);
        ContainerUtils.writeU32(singleRun, 20, samples.sampleCount);
        ContainerUtils.writeU32(singleRun, 24, 1);
        cleanStsc.custom = singleRun;
      }
      planOffsets(cleanTrak, "clean");
      return cleanTrak;
    }
    const newMoov = toNode(moov);
    newMoov.kids = newMoov.kids.filter(removed => removed.type !== "udta" && removed.type !== "meta" && removed.type !== "trak");
    const newMvhd = kidOf(newMoov, "mvhd");
    if (newMvhd) {
      newMvhd.plan = {
        kind: "mvhd",
        duration: finalDuration,
        nextTrackId: nextId
      };
    }
    const newTracks = [];
    trackNodes.forEach((oldTrak, oldIndex) => {
      if (oldIndex === audioTrack) {
        return;
      }
      const shifted = cloneNode(oldTrak);
      if (oldIndex === videoTrack) {
        shifted.kids = shifted.kids.filter(shiftedKid => shiftedKid.type !== "udta");
      }
      planOffsets(shifted, "shift");
      newTracks.push(shifted);
      if (oldIndex === videoTrack) {
        newTracks.push(buildCleanAudio());
        newTracks.push(buildExtendedAudio(true, trackIds[audioTrack]));
        newTracks.push(buildExtendedAudio(false, secondAudioId));
      }
    });
    if (videoTrack > audioTrack) {}
    const mvhdIndex = newMoov.kids.indexOf(newMvhd);
    newMoov.kids.splice(mvhdIndex + 1, 0, ...newTracks);
    function measure(current) {
      if (current.custom) {
        current.outSize = current.custom.length;
        return current.outSize;
      }
      if (current.kids) {
        let sum = 8;
        for (const currentKid of current.kids) {
          sum += measure(currentKid);
        }
        if (current === newMoov) {
          sum += UDTA_SIZE;
        }
        current.outSize = sum;
      } else if (current.plan) {
        const currentPlan = current.plan;
        if (currentPlan.kind === "chunks") {
          current.outSize = 16 + currentPlan.count * currentPlan.width;
        } else if (currentPlan.kind === "stsd") {
          current.outSize = current.end - current.start + (currentPlan.withPce ? pceEntry.length : 0);
        } else if (currentPlan.kind === "stsc-ext") {
          current.outSize = current.end - current.start + currentPlan.extraEntries * 12;
        } else if (currentPlan.kind === "stsz-ext") {
          current.outSize = 20 + (samples.sampleCount + SILENT_SAMPLE_COUNT) * 4;
        } else {
          current.outSize = current.end - current.start;
        }
      } else {
        current.outSize = current.end - current.start;
      }
      return current.outSize;
    }
    const headerSize = ftyp.end - ftyp.start;
    const videoDataLength = mdat.end - mdat.body;
    const silentBytes = SILENT_AAC_SAMPLE.length * SILENT_SAMPLE_COUNT;
    const mdatPayload = audioBytes + videoDataLength + silentBytes + SILENT_AAC_SAMPLE.length;
    const mdatHeaderLength = 8 + mdatPayload <= 0xFFFFFFFF ? 8 : 16;
    let moovSize = 0;
    let dataStart = 0;
    let shift = 0;
    let silentStart = 0;
    while (true) {
      moovSize = measure(newMoov);
      dataStart = headerSize + moovSize + 8 + mdatHeaderLength;
      shift = dataStart - mdat.body;
      silentStart = dataStart + audioBytes + videoDataLength;
      let changed = false;
      for (const offsetEntry of allOffsetNodes) {
        if (offsetEntry.plan.width !== 4) {
          continue;
        }
        let tooBig = false;
        const offsetEntries = offsetEntry.body + 8;
        for (let o = 0; o < offsetEntry.plan.sourceCount && !tooBig; o++) {
          if (sourceView.getUint32(offsetEntries + o * 4, false) + shift + audioBytes > 0xFFFFFFFF) {
            tooBig = true;
          }
        }
        if (silentStart + silentBytes > 0xFFFFFFFF) {
          tooBig = true;
        }
        if (tooBig) {
          offsetEntry.plan.width = 8;
          changed = true;
        }
      }
      if (!changed) {
        break;
      }
    }
    measure(newMoov);
    const outputSize = headerSize + moovSize + 8 + mdatHeaderLength + mdatPayload;
    const output = new Uint8Array(outputSize);
    output.set(source.subarray(ftyp.start, ftyp.end), 0);
    function writeUdta(metaStart) {
      const writeHeader = (hdrPos, hdrLength, hdrType) => {
        ContainerUtils.writeU32(output, hdrPos, hdrLength);
        if (Array.isArray(hdrType)) {
          output.set(hdrType, hdrPos + 4);
        } else {
          ContainerUtils.writeType(output, hdrPos + 4, hdrType);
        }
      };
      const dataBoxSize = 16 + ENCODER_TAG.length;
      const toolBoxSize = 8 + dataBoxSize;
      const ilstBoxSize = 8 + toolBoxSize;
      const metaBoxSize = 45 + ilstBoxSize;
      writeHeader(metaStart, 8 + metaBoxSize, "udta");
      writeHeader(metaStart + 8, metaBoxSize, "meta");
      writeHeader(metaStart + 20, 33, "hdlr");
      ContainerUtils.writeType(output, metaStart + 36, "mdir");
      const ilstStart = metaStart + 20 + 33;
      writeHeader(ilstStart, ilstBoxSize, "ilst");
      writeHeader(ilstStart + 8, toolBoxSize, [169, 116, 111, 111]);
      const dataStartPos = ilstStart + 16;
      writeHeader(dataStartPos, dataBoxSize, "data");
      ContainerUtils.writeU32(output, dataStartPos + 8, 1);
      for (let x = 0; x < ENCODER_TAG.length; x++) {
        output[dataStartPos + 16 + x] = ENCODER_TAG.charCodeAt(x);
      }
      return metaStart + UDTA_SIZE;
    }
    function writeNode(writing, writeAt) {
      if (writing.custom) {
        output.set(writing.custom, writeAt);
        return writeAt + writing.outSize;
      }
      if (writing.kids) {
        ContainerUtils.writeU32(output, writeAt, writing.outSize);
        if (writing.start === 0 && writing.end === 0) {
          ContainerUtils.writeType(output, writeAt + 4, writing.type);
        } else {
          output.set(source.subarray(writing.start + 4, writing.start + 8), writeAt + 4);
        }
        let nextPos = writeAt + 8;
        for (const writingKid of writing.kids) {
          nextPos = writeNode(writingKid, nextPos);
        }
        if (writing === newMoov) {
          nextPos = writeUdta(nextPos);
        }
        return nextPos;
      }
      const spec = writing.plan;
      if (!spec) {
        output.set(source.subarray(writing.start, writing.end), writeAt);
        return writeAt + writing.outSize;
      }
      if (spec.kind === "chunks") {
        ContainerUtils.writeU32(output, writeAt, writing.outSize);
        ContainerUtils.writeType(output, writeAt + 4, spec.width === 8 ? "co64" : "stco");
        output.set(source.subarray(writing.body, writing.body + 4), writeAt + 8);
        ContainerUtils.writeU32(output, writeAt + 12, spec.count);
        let slot = writeAt + 16;
        const pushOffset = offsetValue => {
          if (spec.width === 8) {
            ContainerUtils.writeU64(output, slot, offsetValue);
          } else {
            ContainerUtils.writeU32(output, slot, offsetValue);
          }
          slot += spec.width;
        };
        if (spec.mode === "clean") {
          pushOffset(dataStart + insertPoint);
        } else {
          const srcEntries = writing.body + 8;
          for (let ii = 0; ii < spec.sourceCount; ii++) {
            const oldOffset = spec.sourceWide ? Number(sourceView.getBigUint64(srcEntries + ii * 8, false)) : sourceView.getUint32(srcEntries + ii * 4, false);
            if (oldOffset < mdat.body || oldOffset >= mdat.end) {
              fail("sample-out-of-range", "A chunk offset points outside the media data.");
            }
            pushOffset(oldOffset + shift + (oldOffset >= splitOffset ? audioBytes : 0));
          }
          if (spec.mode === "extended") {
            for (let jj = 0; jj < SILENT_SAMPLE_COUNT; jj++) {
              pushOffset(silentStart + jj * SILENT_AAC_SAMPLE.length);
            }
          }
        }
        return writeAt + writing.outSize;
      }
      if (spec.kind === "stsd") {
        output.set(source.subarray(writing.start, writing.end), writeAt);
        if (spec.withPce) {
          output.set(pceEntry, writeAt + (writing.end - writing.start));
          ContainerUtils.writeU32(output, writeAt, writing.outSize);
          const stsdCount = sourceView.getUint32(writing.body + 4, false);
          ContainerUtils.writeU32(output, writeAt + (writing.body - writing.start) + 4, stsdCount + 1);
        }
        return writeAt + writing.outSize;
      }
      if (spec.kind === "stsz-ext") {
        ContainerUtils.writeU32(output, writeAt, writing.outSize);
        ContainerUtils.writeType(output, writeAt + 4, "stsz");
        output.set(source.subarray(writing.body, writing.body + 4), writeAt + 8);
        ContainerUtils.writeU32(output, writeAt + 12, 0);
        ContainerUtils.writeU32(output, writeAt + 16, samples.sampleCount + SILENT_SAMPLE_COUNT);
        let sizeSlot = writeAt + 20;
        for (let kk = 0; kk < samples.sampleCount; kk++, sizeSlot += 4) {
          ContainerUtils.writeU32(output, sizeSlot, ContainerUtils.sampleSizeAt(sourceView, samples, kk));
        }
        for (let mm = 0; mm < SILENT_SAMPLE_COUNT; mm++, sizeSlot += 4) {
          ContainerUtils.writeU32(output, sizeSlot, SILENT_AAC_SAMPLE.length);
        }
        return writeAt + writing.outSize;
      }
      output.set(source.subarray(writing.start, writing.end), writeAt);
      const bodyPos = writeAt + (writing.body - writing.start);
      const version1 = source[writing.body] === 1;
      if (spec.kind === "mvhd") {
        if (version1) {
          ContainerUtils.writeU64(output, bodyPos + 24, spec.duration);
        } else {
          ContainerUtils.writeU32(output, bodyPos + 16, spec.duration);
        }
        ContainerUtils.writeU32(output, writeAt + writing.outSize - 4, spec.nextTrackId);
      } else if (spec.kind === "tkhd") {
        if (spec.id !== null && spec.id !== undefined) {
          ContainerUtils.writeU32(output, bodyPos + (version1 ? 20 : 12), spec.id);
        }
        if (spec.duration !== null && spec.duration !== undefined) {
          if (version1) {
            ContainerUtils.writeU64(output, bodyPos + 28, spec.duration);
          } else {
            ContainerUtils.writeU32(output, bodyPos + 20, spec.duration);
          }
        }
      } else if (spec.kind === "mdhd") {
        if (version1) {
          ContainerUtils.writeU64(output, bodyPos + 24, spec.duration);
        } else {
          ContainerUtils.writeU32(output, bodyPos + 16, spec.duration);
        }
      } else if (spec.kind === "stts-ext") {
        const timeEntries = sourceView.getUint32(writing.body + 4, false);
        const deltaPos = bodyPos + 8 + (timeEntries - 1) * 8;
        ContainerUtils.writeU32(output, deltaPos, sourceView.getUint32(writing.body + 8 + (timeEntries - 1) * 8, false) + SILENT_SAMPLE_COUNT);
      } else if (spec.kind === "stsc-ext") {
        const runsBefore = sourceView.getUint32(writing.body + 4, false);
        ContainerUtils.writeU32(output, bodyPos + 4, runsBefore + spec.extraEntries);
        let runPos = writeAt + (writing.end - writing.start);
        const nextChunk = samples.chunkCount + 1;
        const gap = SILENT_SAMPLE_COUNT - PCE_SAMPLE_COUNT;
        if (spec.extraEntries === 2) {
          ContainerUtils.writeU32(output, runPos, nextChunk);
          ContainerUtils.writeU32(output, runPos + 4, 1);
          ContainerUtils.writeU32(output, runPos + 8, 1);
          runPos += 12;
        }
        if (spec.extraEntries >= 1) {
          ContainerUtils.writeU32(output, runPos, nextChunk + gap);
          ContainerUtils.writeU32(output, runPos + 4, 1);
          ContainerUtils.writeU32(output, runPos + 8, spec.withPce ? 2 : 1);
        }
        ContainerUtils.writeU32(output, writeAt, writing.outSize);
      } else if (spec.kind === "sbgp-ext") {
        const sbgpVersion = source[writing.body];
        const countPos = bodyPos + 8 + (sbgpVersion === 1 ? 4 : 0);
        const groupPos = writing.body + 8 + (sbgpVersion === 1 ? 4 : 0);
        if (groupPos + 4 <= writing.end) {
          const groupCount = sourceView.getUint32(groupPos, false);
          if (groupCount > 0) {
            const firstCountPos = groupPos + 4;
            const firstGroupCount = sourceView.getUint32(firstCountPos, false);
            if (firstGroupCount === samples.sampleCount) {
              ContainerUtils.writeU32(output, bodyPos + 8 + (sbgpVersion === 1 ? 4 : 0) + 4, firstGroupCount + SILENT_SAMPLE_COUNT);
            }
          }
        }
      }
      return writeAt + writing.outSize;
    }
    let end = writeNode(newMoov, headerSize);
    ContainerUtils.writeU32(output, end, 8);
    ContainerUtils.writeType(output, end + 4, "free");
    end += 8;
    if (mdatHeaderLength === 8) {
      ContainerUtils.writeU32(output, end, 8 + mdatPayload);
      ContainerUtils.writeType(output, end + 4, "mdat");
    } else {
      ContainerUtils.writeU32(output, end, 1);
      ContainerUtils.writeType(output, end + 4, "mdat");
      ContainerUtils.writeU64(output, end + 8, 16 + mdatPayload);
    }
    end += mdatHeaderLength;
    output.set(source.subarray(mdat.body, splitOffset), end);
    end += insertPoint;
    for (const audioPiece of audioSpans) {
      output.set(source.subarray(audioPiece.offset, audioPiece.offset + audioPiece.size), end);
      end += audioPiece.size;
    }
    output.set(source.subarray(splitOffset, mdat.end), end);
    end += videoDataLength - insertPoint;
    for (let nn = 0; nn < SILENT_SAMPLE_COUNT + 1; nn++) {
      output.set(SILENT_AAC_SAMPLE, end);
      end += SILENT_AAC_SAMPLE.length;
    }
    return {
      bytes: output,
      report: {
        layout: "ftyp-moov-free-mdat",
        containerMode: "multi-audio-sound",
        moovBeforeMdat: true,
        movieTimescale: timescale,
        audioTracks: 3,
        audioSilentSamples: SILENT_SAMPLE_COUNT,
        audioPceSamples: PCE_SAMPLE_COUNT,
        duplicateAudioBytes: audioBytes,
        duplicateInsertChunk: insertChunk,
        duplicateInsertOffset: insertPoint,
        chunkOffsetShift: shift,
        inputBytes: source.byteLength,
        outputBytes: output.byteLength
      }
    };
  }
  function prepare(anyInput) {
    try {
      return prepareMultiAudio(anyInput);
    } catch (primaryErr) {
      if (!legacyEngine) {
        throw primaryErr;
      }
      const fallback = legacyEngine.prepare(anyInput);
      fallback.report = {
        ...fallback.report,
        containerMode: "legacy-fallback",
        fallbackReason: primaryErr.message
      };
      return fallback;
    }
  }
  globalThis.FastStart = {
    prepare: prepare
  };
})();


/* Jembatan ke upload-card.js */
(() => {
  "use strict";
  function processAndReport(input) {
    const bytes = ContainerUtils.asBytes(input);
    if (!bytes.length) throw new Error("File video kosong.");
    return globalThis.FastStart.prepare(bytes);
  }
  globalThis.HidzzMp4Patcher = {
    version: "1.6.0",
    engine: "TikTok Enhancer by HIDZZ Method",
    processAndReport,
    patchWithReport: processAndReport,
    quickPatch: (b) => processAndReport(b).bytes,
    patchContainer: (b) => processAndReport(b).bytes
  };
})();
