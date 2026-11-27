import { RateLimitError } from "@/lib/errors";

export interface RateLimitOptions {
  limit: number;
  windowSec: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

interface Bucket {
  count: number;
  resetAt: number;
}

const memory = new Map<string, Bucket>();

function memoryLimit(key: string, { limit, windowSec }: RateLimitOptions, now = Date.now()): RateLimitResult {
  if (memory.size > 5000) {
    for (const [k, b] of memory) if (b.resetAt <= now) memory.delete(k);
  }
  const bucket = memory.get(key);
  if (!bucket || bucket.resetAt <= now) {
    memory.set(key, { count: 1, resetAt: now + windowSec * 1000 });
    return { allowed: true, remaining: limit - 1, retryAfterSec: 0 };
  }
  bucket.count += 1;
  const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
  return { allowed: bucket.count <= limit, remaining: Math.max(0, limit - bucket.count), retryAfterSec };
}

async function upstashLimit(key: string, { limit, windowSec }: RateLimitOptions): Promise<RateLimitResult | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  try {
    const res = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify([
        ["INCR", key],
        ["EXPIRE", key, windowSec, "NX"],
        ["TTL", key],
      ]),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const out = (await res.json()) as { result: number }[];
    const count = Number(out[0]?.result ?? 0);
    const ttl = Number(out[2]?.result ?? windowSec);
    return { allowed: count <= limit, remaining: Math.max(0, limit - count), retryAfterSec: Math.max(1, ttl) };
  } catch {
    return null;
  }
}

/** Shared Redis when configured, otherwise per-instance memory (fine for a single server). */
export async function rateLimit(key: string, options: RateLimitOptions): Promise<RateLimitResult> {
  return (await upstashLimit(`rl:${key}`, options)) ?? memoryLimit(`rl:${key}`, options);
}

export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

export const LIMITS = {
  login: { limit: 8, windowSec: 15 * 60 },
  loginIp: { limit: 40, windowSec: 15 * 60 },
  inviteAccept: { limit: 10, windowSec: 15 * 60 },
  publicRead: { limit: 120, windowSec: 60 },
  orderPlace: { limit: 10, windowSec: 60 },
  aiScan: { limit: 10, windowSec: 60 * 60 },
} as const satisfies Record<string, RateLimitOptions>;

/** Throws RateLimitError (429) when the caller exceeds the budget for this scope. */
export async function enforceRateLimit(
  req: Request,
  scope: keyof typeof LIMITS,
  extraKey?: string
): Promise<void> {
  const key = [scope, clientIp(req), extraKey].filter(Boolean).join(":");
  const result = await rateLimit(key, LIMITS[scope]);
  if (!result.allowed) throw new RateLimitError(result.retryAfterSec);
}

export function resetRateLimitsForTests(): void {
  memory.clear();
}
