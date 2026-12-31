export async function fetchTikTokOEmbed(url) {
  const endpoint = new URL("https://www.tiktok.com/oembed");
  endpoint.searchParams.set("url", url);

  const response = await fetch(endpoint.toString(), {
    headers: { "Accept": "application/json", "User-Agent": "HIDZZ-TikTok-Analyzer/1.1" },
    signal: AbortSignal.timeout(4000),
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`TikTok oEmbed HTTP ${response.status}`);

  const data = await response.json();
  if (!data || data.type !== "video") {
    throw new Error("TikTok oEmbed did not return video metadata.");
  }
  return { data, source: "TikTok oEmbed", resolvedUrl: url };
}
