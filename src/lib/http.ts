import { isIP } from "node:net";
import { createHash } from "node:crypto";

const buckets = new Map<string, { count: number; until: number }>();
let cleanupAt = 0;

function blocked(seconds: number) {
  return Response.json(
    {
      error:
        "İstek sınırına ulaşıldı. " + seconds + " saniye sonra tekrar deneyin.",
    },
    {
      status: 429,
      headers: { "Retry-After": String(seconds), "Cache-Control": "no-store" },
    },
  );
}

// A single Redis command starts the expiry exactly once across all workers.
const windowScript = `
local n = redis.call('INCR', KEYS[1])
local t = redis.call('PTTL', KEYS[1])
if t < 0 then
  redis.call('PEXPIRE', KEYS[1], 60000)
  t = 60000
end
return {n,t}`;

async function distributed(key: string) {
  const endpoint = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!endpoint || !token) return null;
  try {
    const url = new URL(endpoint);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    const response = await fetch(url, {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(1800),
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(["EVAL", windowScript, "1", "aps:v4:" + key]),
    });
    if (!response.ok) return null;
    const { result, error } = await response.json();
    if (error || !Array.isArray(result) || result.length !== 2) return null;
    const [count, ms] = result.map(Number);
    if (
      !Number.isSafeInteger(count) ||
      count < 1 ||
      !Number.isSafeInteger(ms) ||
      ms < 0 ||
      ms > 60000
    )
      return null;
    return { count, wait: Math.max(1, Math.ceil(ms / 1000)) };
  } catch {
    return null;
  }
}

export async function rateLimit(
  req: Request,
  scope: "agent" | "upload",
  limit: number,
) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "";
  const id =
    isIP(ip) === 6 && !ip.includes("%")
      ? new URL("http://[" + ip + "]/").hostname
      : isIP(ip)
        ? ip
        : "local";
  const key = scope + ":" + createHash("sha256").update(id).digest("hex");
  const shared = await distributed(key);
  if (shared) return shared.count > limit ? blocked(shared.wait) : undefined;

  const now = Date.now();
  if (now >= cleanupAt) {
    for (const [id, v] of buckets) if (v.until <= now) buckets.delete(id);
    cleanupAt = now + 60000;
  }
  let entry = buckets.get(key);
  if (!entry || entry.until <= now) {
    if (!entry && buckets.size >= 10000) return blocked(60);
    entry = { count: 0, until: now + 60000 };
    buckets.set(key, entry);
  }
  if (++entry.count > limit)
    return blocked(Math.ceil((entry.until - now) / 1000));
}

// Only grant browser access to explicitly enabled native WebView origins.
export function withMobileCors(req: Request, response: Response) {
  const origin = req.headers.get("origin");
  if (
    process.env.ENABLE_MOBILE_CORS === "true" &&
    (origin === "capacitor://localhost" || origin === "https://localhost")
  ) {
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    response.headers.set("Access-Control-Allow-Headers", "Content-Type");
    response.headers.append("Vary", "Origin");
  }
  return response;
}
export function mobileOptions(req: Request) {
  return withMobileCors(req, new Response(null, { status: 204 }));
}
// Also enforce the byte limit when Content-Length is absent.
export async function boundedBody(req: Request, limit: number) {
  if (Number(req.headers.get("content-length")) > limit) return null;
  const reader = req.body?.getReader();
  const chunks: Buffer[] = [];
  let total = 0;
  if (reader)
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > limit) {
        await reader.cancel();
        return null;
      }
      chunks.push(Buffer.from(value));
    }
  return Buffer.concat(chunks, total);
}
