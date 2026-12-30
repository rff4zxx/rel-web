const TIMEOUT_MS = 4500;
export const PAGE_USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36";

function parseJsonScript(html, id) {
  const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = html.match(new RegExp(`<script[^>]+id=["']${escaped}["'][^>]*>([\\s\\S]*?)<\\/script>`, "i"));
  if (!match?.[1]) return null;
  try {
    return JSON.parse(match[1]);
  } catch {
    return null;
  }
}

function findVideoObject(value, depth = 0) {
  if (!value || typeof value !== "object" || depth > 18) return null;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findVideoObject(item, depth + 1);
      if (found) return found;
    }
    return null;
  }

  const obj = value;
  const item = obj.itemStruct || obj.itemInfo?.itemStruct;
  if (item && typeof item === "object" && item.video && item.stats) return item;

  if (obj.video && obj.stats && (obj.author || obj.authorInfo)) return obj;

  for (const child of Object.values(obj)) {
    const found = findVideoObject(child, depth + 1);
    if (found) return found;
  }
  return null;
}

export async function fetchTikTokPage(inputUrl) {
  const response = await fetch(inputUrl, {
    redirect: "follow",
    headers: {
      "Accept": "text/html,application/xhtml+xml",
      "Accept-Language": "en-US,en;q=0.9,id;q=0.8",
      "User-Agent": PAGE_USER_AGENT
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`TikTok Page HTTP ${response.status}`);

  const html = await response.text();
  const universal = parseJsonScript(html, "__UNIVERSAL_DATA_FOR_REHYDRATION__");
  const sigi = parseJsonScript(html, "SIGI_STATE");
  const item = findVideoObject(universal) || findVideoObject(sigi);
  if (!item) throw new Error("TikTok video metadata structure not found.");

  const cookie = (response.headers.getSetCookie?.() ?? [])
    .map((c) => c.split(";")[0])
    .filter(Boolean)
    .join("; ");

  return {
    data: item,
    cookie: cookie || undefined,
    source: "TikTok Page",
    resolvedUrl: response.url || inputUrl
  };
}
