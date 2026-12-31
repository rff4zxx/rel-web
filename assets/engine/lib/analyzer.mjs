import { fetchTikTokPage, PAGE_USER_AGENT } from "./providers/tiktok-page.mjs";
import { fetchTikTokOEmbed } from "./providers/oembed.mjs";
import { fetchTikWmShadowban } from "./providers/tikwm-shadowban.mjs";
import { NOT_INSPECTED_WARNING, mergeProbe } from "./merge-probe.mjs";
import { buildMethod, inspectMp4, joinNames } from "./mp4-inspect.mjs";
import { normalizeTikTokUrl, resolveTikTokUrl } from "./tiktok-url.mjs";

const num = (value) => {
  if (value === undefined || value === null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const iso = (seconds) => {
  if (seconds === null || seconds <= 0) return null;
  const date = new Date(seconds * 1000);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

/**
 * TikTok video IDs are snowflakes: the first 32 bits are the upload time in Unix seconds.
 * Used when the page did not give createTime.
 */
function uploadedAtFromId(id) {
  if (!id || !/^\d{16,20}$/.test(id)) return null;
  const seconds = Number(BigInt(id) / BigInt(4294967296));
  const year = new Date(seconds * 1000).getUTCFullYear();
  return year >= 2016 && year <= new Date().getUTCFullYear() + 1 ? iso(seconds) : null;
}

const str = (value) =>
  value === undefined || value === null || value === "" ? null : String(value);

/** Restriction flags in the TikTok page metadata (private, under review, muted, not passed review, warning labels). */
function pageRestriction(d) {
  const flags = [d.privateItem, d.secret, d.showNotPass, d.itemMute, d.isReviewing];
  const warned = Array.isArray(d.warnInfo) && d.warnInfo.length > 0;
  if (warned || flags.some((f) => f === true)) return true;
  return flags.some((f) => typeof f === "boolean") ? false : null;
}

/** m:ss, e.g. 18 -> "0:18", 75 -> "1:15" */
const clock = (seconds) => {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** Content categories from the page data, in TikTok's order, without duplicates. */
function pageCategories(d) {
  const raw = Array.isArray(d.diversificationLabels) ? d.diversificationLabels : [];
  const labels = raw.map((l) => (typeof l === "string" ? l.trim() : "")).filter(Boolean);
  const unique = labels.filter((l, i) => labels.indexOf(l) === i);
  return unique.length ? unique : undefined;
}

function soundName(title, author) {
  if (!title) return null;
  const name = title.trim();
  return /^(original sound|suara asli)$/i.test(name) && author ? `${name} - ${author}` : name;
}

const soundLabel = (name, seconds) =>
  name ? (seconds && seconds > 0 ? `${name} • ${clock(seconds)}` : name) : null;

const regionName = (code) => {
  if (!code) return null;
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code.toUpperCase()) || code.toUpperCase();
  } catch {
    return code.toUpperCase();
  }
};

function normalizeProvider(result) {
  const d = result.data || {};
  if (result.source === "TikTok Page") {
    const video = d.video || {};
    const stats = d.stats || {};
    const author = d.author || d.authorInfo || {};
    return {
      id: str(d.id),
      caption: str(d.desc),
      cover: str(video.cover || video.originCover || video.dynamicCover),
      playUrl: str(video.playAddr || video.downloadAddr),
      durationSeconds: num(video.duration),
      width: num(video.width),
      height: num(video.height),
      sizeBytes: num(video.size),
      bitrate: num(video.bitrate),
      username: str(author.uniqueId || author.unique_id),
      nickname: str(author.nickname),
      avatar: str(author.avatarLarger || author.avatarMedium || author.avatarThumb),
      views: num(stats.playCount),
      likes: num(stats.diggCount),
      comments: num(stats.commentCount),
      shares: num(stats.shareCount),
      saves: num(stats.collectCount),
      regionCode: str(d.locationCreated),
      categories: pageCategories(d),
      soundTitle: str(d.music?.title),
      soundAuthor: str(d.music?.authorName),
      soundDuration: num(d.music?.duration),
      soundOriginal: typeof d.music?.original === "boolean" ? d.music.original : null,
      uploadedAt: iso(num(d.createTime)),
      restricted: pageRestriction(d)
    };
  }

  if (result.source === "TikTok oEmbed") {
    const authorUrl = str(d.author_url);
    const username = authorUrl?.match(/@([^/?]+)/)?.[1] || null;
    return {
      id: str(d.embed_product_id),
      caption: str(d.title),
      cover: str(d.thumbnail_url),
      username,
      nickname: str(d.author_name)
    };
  }

  return {};
}

// An id alone is not useful: oEmbed returns a bare object for some short links.
const hasUsefulMetadata = (d) =>
  Boolean(
    d.caption || d.username || d.nickname || d.durationSeconds ||
    [d.views, d.likes, d.comments, d.shares, d.saves].some((v) => v !== undefined && v !== null)
  );

export async function analyzeTikTok(input, opts = {}) {
  const inputUrl = normalizeTikTokUrl(input);
  const resolvedUrl = await resolveTikTokUrl(inputUrl);

  const providers = [
    { name: "TikTok Page", run: () => fetchTikTokPage(resolvedUrl) },
    { name: "TikTok oEmbed", run: () => fetchTikTokOEmbed(resolvedUrl) }
  ];
  // Kept apart from the providers so TikWM can never fill any other field.
  const tikwm = fetchTikWmShadowban(resolvedUrl).then(
    (restricted) => ({ restricted }),
    (error) => ({ error: error instanceof Error ? error.message : "failed" })
  );
  const settled = await Promise.allSettled(providers.map((p) => p.run()));
  const tikwmResult = await tikwm;

  const merged = {};
  const sources = [];
  const warnings = [];
  let pageItem = null;
  let pageCookie = "";
  let anyRestricted = false;
  let anyClear = false;

  settled.forEach((outcome, i) => {
    const provider = providers[i];
    if (outcome.status === "rejected") {
      const msg = outcome.reason instanceof Error ? outcome.reason.message : "failed";
      warnings.push(`${provider.name}: ${msg}`);
      return;
    }
    const candidate = normalizeProvider(outcome.value);
    if (outcome.value.source === "TikTok Page") {
      pageItem = outcome.value.data;
      pageCookie = outcome.value.cookie || "";
    }
    if (candidate.restricted === true) anyRestricted = true;
    if (candidate.restricted === false) anyClear = true;
    let added = false;
    for (const [key, value] of Object.entries(candidate)) {
      if ((merged[key] === undefined || merged[key] === null || merged[key] === "") &&
          value !== undefined && value !== null && value !== "") {
        merged[key] = value;
        if (key !== "id") added = true;
      }
    }
    if (added) sources.push(outcome.value.source);
  });

  if (!hasUsefulMetadata(merged)) {
    throw new Error(
      "Could not retrieve video metadata from any provider. Try again in a few seconds or use a full link (tiktok.com/@user/video/...)." +
      (warnings.length ? ` Details: ${warnings.join(" -> ")}` : "")
    );
  }

  let bitrateEstimated = false;
  if (!merged.bitrate && merged.sizeBytes && merged.durationSeconds) {
    merged.bitrate = Math.round((merged.sizeBytes * 8) / merged.durationSeconds);
    bitrateEstimated = true;
    warnings.push("Bitrate is an average estimate (file size / duration), not read from the video stream.");
  }

  warnings.push(NOT_INSPECTED_WARNING);

  const idTime = uploadedAtFromId(merged.id || null);
  const uploadedAtFromIdFlag = Boolean(!merged.uploadedAt && idTime);
  if (uploadedAtFromIdFlag) {
    warnings.push("Upload date was derived from the video snowflake ID, not directly from page metadata.");
  }

  // Shadowban: TikWM first; public page flags only when TikWM is limited, fails or omits the field.
  let shadowban;
  let shadowbanSource = null;
  if (tikwmResult.error === undefined) {
    shadowban = tikwmResult.restricted ? "Restricted" : "Safe";
    shadowbanSource = "TikWM";
  } else {
    shadowban = anyRestricted ? "Restricted" : anyClear ? "Safe" : "Unknown";
    if (shadowban !== "Unknown") shadowbanSource = "TikTok Page";
    warnings.push(`Shadowban check fell back to public page data (${tikwmResult.error})`);
  }
  if (shadowbanSource === "TikWM") {
    warnings.push("Restriction status is inferred from TikWM's is_nff_or_nr flag and is not an official TikTok diagnosis.");
  } else if (shadowbanSource) {
    warnings.push("Restriction status is inferred from page metadata flags (private, review, muted, warnings) and is not an official TikTok diagnosis.");
  }

  const result = {
    ok: true,
    source: sources.join(" + ") || "Unknown",
    inputUrl,
    resolvedUrl,
    video: {
      id: merged.id || null,
      caption: merged.caption || null,
      cover: merged.cover || null,
      playUrl: merged.playUrl || null,
      durationSeconds: merged.durationSeconds ?? null,
      width: merged.width ?? null,
      height: merged.height ?? null,
      sizeBytes: merged.sizeBytes ?? null,
      bitrate: merged.bitrate ?? null,
      fps: null,
      codec: null,
      hdr: null,
      isHdr: null,
      method: null,
      encoder: null,
      uploadedAt: merged.uploadedAt || idTime
    },
    sound: (() => {
      const name = soundName(merged.soundTitle || null, merged.soundAuthor || null);
      return {
        title: name,
        author: merged.soundAuthor || null,
        durationSeconds: merged.soundDuration ?? null,
        original: merged.soundOriginal ?? null,
        label: soundLabel(name, merged.soundDuration ?? null)
      };
    })(),
    info: {
      region: regionName(merged.regionCode || null),
      regionCode: merged.regionCode ? merged.regionCode.toUpperCase() : null,
      categories: merged.categories ?? [],
      shadowban,
      shadowbanSource
    },
    creator: {
      username: merged.username || null,
      nickname: merged.nickname || null,
      avatar: merged.avatar || null
    },
    statistics: {
      views: merged.views ?? null,
      likes: merged.likes ?? null,
      comments: merged.comments ?? null,
      shares: merged.shares ?? null,
      saves: merged.saves ?? null
    },
    metaFlags: {
      bitrateEstimated,
      uploadedAtFromId: uploadedAtFromIdFlag,
      shadowbanInferred: shadowban !== "Unknown",
      oembedOnly: sources.length === 1 && sources[0] === "TikTok oEmbed"
    },
    warnings
  };

  if (opts.inspect !== false) {
    const streams = streamCandidates(pageItem, pageCookie);
    const failures = [];
    const deadline = Date.now() + 14000;
    let first = null;
    const signatures = [];
    let encoderFrom = null;

    for (const stream of streams.slice(0, 5)) {
      const left = deadline - Date.now();
      if (left < 1500) break;
      try {
        const probe = await inspectMp4(stream.url, {
          signal: AbortSignal.timeout(Math.min(left, 8000)),
          headers: stream.headers
        });
        if (!first) first = { probe, url: stream.url };
        if (!encoderFrom && probe.encoder) encoderFrom = probe;
        if (probe.signature) {
          signatures.push(...probe.signature.split(" + "));
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : "failed";
        if (!failures.includes(msg)) failures.push(msg);
      }
    }

    if (first) {
      result.video.playUrl = first.url;
      const signature = joinNames(signatures);
      const encoder = first.probe.encoder ?? encoderFrom?.encoder ?? null;
      const probe = { ...first.probe, signature, encoder, method: buildMethod(signature, encoder) };
      const probed = mergeProbe(result, probe);
      if (!probe.method) {
        const seen = Object.entries(first.probe.tags).map(([k, v]) => `${k}=${v.length > 60 ? v.slice(0, 60) + "..." : v}`);
        probed.warnings.push(`No Method/encoder tag found in the TikTok-served stream. Tags read: ${seen.length ? seen.join(" | ") : "(none)"}`);
      } else if (!signature) {
        probed.warnings.push("No patcher signature found in this file; Method was derived from encoder metadata.");
      }
      return { ...probed, inspected: true };
    }
    if (failures.length) result.warnings.push(`Stream inspection failed: ${failures.join(" | ")}`);
    else if (!streams.length) result.warnings.push("Stream inspection skipped: no video stream URL from provider.");
  }
  return result;
}

function streamCandidates(page, cookie) {
  const list = [];
  if (page?.video) {
    const headers = { Referer: "https://www.tiktok.com/", "User-Agent": PAGE_USER_AGENT };
    if (cookie) headers.Cookie = cookie;
    const v = page.video;
    const urls = [
      v.downloadAddr,
      v.playAddr,
      ...(Array.isArray(v.bitrateInfo) ? v.bitrateInfo.flatMap((b) => b?.PlayAddr?.UrlList ?? []) : [])
    ];
    for (const u of urls) {
      if (typeof u === "string" && u.startsWith("http")) list.push({ url: u, headers });
    }
  }
  return list.filter((s, i) => list.findIndex((o) => o.url === s.url) === i);
}
