// TikWM is used ONLY for the shadowban flag. No statistics, stream or other metadata is read from it.
export async function fetchTikWmShadowban(url) {
  const endpoint = new URL("https://www.tikwm.com/api/");
  endpoint.searchParams.set("url", url);
  endpoint.searchParams.set("hd", "1");

  const response = await fetch(endpoint.toString(), {
    headers: { "Accept": "application/json", "User-Agent": "HIDZZ-TikTok-Analyzer/1.1" },
    signal: AbortSignal.timeout(4000),
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`TikWM HTTP ${response.status}`);

  const body = await response.json();
  // Rate limit and other failures come back as HTTP 200 with a non-zero code.
  if (body?.code !== 0) throw new Error(`TikWM: ${body?.msg || "request failed"}`);

  const flag = body.data?.is_nff_or_nr;
  if (flag === true || flag === 1) return true;
  if (flag === false || flag === 0) return false;
  throw new Error("TikWM response has no is_nff_or_nr field.");
}
