const ALLOWED = ["tiktok.com", "www.tiktok.com", "m.tiktok.com", "vt.tiktok.com", "vm.tiktok.com"];

const allowedHost = (host) =>
  ALLOWED.some((domain) => host === domain || host.endsWith("." + domain));

/** Pulls the first URL out of the input (people paste "caption + link") and validates it. */
export function normalizeTikTokUrl(input) {
  const match = String(input || "").match(/https?:\/\/[^\s]+/i);
  const raw = (match ? match[0] : String(input || "").trim()).replace(/[),.!?]+$/, "");
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Invalid URL. Paste a complete TikTok link (e.g. https://www.tiktok.com/@user/video/... or https://vt.tiktok.com/...).");
  }
  if (!allowedHost(url.hostname.toLowerCase())) {
    throw new Error("URL is not a valid TikTok link.");
  }
  url.protocol = "https:";
  return url.toString();
}

const VIDEO_PATH = /\/@[^/]+\/(video|photo)\/\d+/;

/** Drops tracking query/hash so providers get a clean canonical link. */
function canonical(url) {
  const clean = new URL(url.toString());
  clean.search = "";
  clean.hash = "";
  return clean.toString();
}

/**
 * Short links (vt./vm.tiktok.com) are followed manually to the real
 * https://www.tiktok.com/@user/video/ID address. Some providers
 * reject the short form.
 * Never throws: falls back to the original URL.
 */
export async function resolveTikTokUrl(inputUrl) {
  let current = new URL(inputUrl);
  if (VIDEO_PATH.test(current.pathname)) return canonical(current);

  for (let hop = 0; hop < 6; hop++) {
    try {
      const response = await fetch(current.toString(), {
        method: "GET",
        redirect: "manual",
        headers: {
          "Accept": "text/html",
          "User-Agent": "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36"
        },
        signal: AbortSignal.timeout(4000),
        cache: "no-store"
      });
      const location = response.headers.get("location");
      if (!location) break;
      const next = new URL(location, current);
      if (!allowedHost(next.hostname.toLowerCase())) break;
      current = next;
      if (VIDEO_PATH.test(current.pathname)) return canonical(current);
    } catch {
      break;
    }
  }
  return inputUrl;
}
