/**
 * Zero-dependency Upstash Redis REST helper for Serverless persistence on Vercel.
 * - Automatically active when UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are set
 * - Gracefully no-ops in local development so local JSON files continue working offline
 */

export function isUpstashConfigured(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL?.trim() &&
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
  );
}

async function runUpstashCommand<T = unknown>(
  args: (string | number)[]
): Promise<T | null> {
  const baseUrl = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!baseUrl || !token) return null;

  try {
    const res = await fetch(baseUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(args),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: T };
    return data.result ?? null;
  } catch {
    return null;
  }
}

export async function kvGet(key: string): Promise<string | null> {
  const res = await runUpstashCommand<string | null>(["GET", key]);
  return typeof res === "string" ? res : res != null ? String(res) : null;
}

export async function kvSet(key: string, value: string): Promise<boolean> {
  const res = await runUpstashCommand<string>(["SET", key, value]);
  return res === "OK";
}

export async function kvIncrBy(key: string, by = 1): Promise<number | null> {
  const res = await runUpstashCommand<number>(["INCRBY", key, by]);
  return typeof res === "number" ? res : null;
}
