import { analyzeTikTok } from "../assets/engine/lib/analyzer.mjs";
import { jsonError, jsonResponse } from "../assets/engine/lib/http.mjs";

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") return JSON.parse(req.body);
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return jsonError(res, "Method not allowed. Use POST.", 405);
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return jsonError(res, "Invalid JSON request body.", 400);
  }

  if (typeof body?.url !== "string" || !body.url.trim()) {
    return jsonError(res, "Enter a TikTok URL.", 400);
  }

  try {
    const result = await analyzeTikTok(body.url);
    return jsonResponse(res, result, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Analysis failed.";
    const isClientError = /Invalid URL|not a valid TikTok link/i.test(msg);
    return jsonError(res, msg, isClientError ? 400 : 502);
  }
}
