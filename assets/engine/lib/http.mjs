export function jsonResponse(res, payload, status = 200, headers = {}) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  for (const [k, v] of Object.entries(headers)) {
    res.setHeader(k, v);
  }
  res.end(JSON.stringify(payload));
}

export function jsonError(res, message, status = 400) {
  return jsonResponse(res, { ok: false, error: message }, status, {
    "Cache-Control": "no-store"
  });
}

export function requireBotKey(req) {
  const expected = process.env.BOT_API_KEY;
  if (!expected) {
    return { ok: false, status: 503, message: "BOT_API_KEY is not configured." };
  }
  const supplied = req.headers?.["x-api-key"] || req.headers?.get?.("x-api-key");
  if (!supplied || supplied !== expected) {
    return { ok: false, status: 401, message: "Invalid API key." };
  }
  return { ok: true };
}
