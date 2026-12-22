export const STRIPE_API = "https://api.stripe.com/v1";
export const STRIPE_VERSION = "2025-10-29.clover";

// Money is handled as integer minor units everywhere, never floats.
export function moneyToMinor(value: unknown): number | null {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100);
}

export function formatMinor(minor: number, currency = "USD") {
  return `${(Number(minor || 0) / 100).toFixed(2)} ${String(currency || "USD").toUpperCase()}`;
}

export async function stripeRequest(
  key: string,
  method: "GET" | "POST",
  path: string,
  params?: URLSearchParams,
  idempotencyKey?: string
): Promise<any> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${key}`,
    "Stripe-Version": STRIPE_VERSION
  };
  let body: string | undefined;
  if (params && method !== "GET") {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    body = params.toString();
  }
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;

  const res = await fetch(`${STRIPE_API}${path}`, {
    method,
    headers,
    body,
    signal: AbortSignal.timeout(20000)
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error?.message || `Stripe request failed (${res.status})`);
  return json;
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Verifies the Stripe-Signature header against the raw request body.
export async function verifyStripeSignature(
  payload: string,
  header: string,
  secret: string,
  toleranceSeconds = 300
): Promise<boolean> {
  const parts: Record<string, string[]> = {};
  for (const chunk of String(header || "").split(",")) {
    const i = chunk.indexOf("=");
    if (i <= 0) continue;
    const k = chunk.slice(0, i).trim();
    const v = chunk.slice(i + 1).trim();
    (parts[k] = parts[k] || []).push(v);
  }
  const timestamp = Number(parts.t?.[0]);
  if (!timestamp) return false;
  if (Math.abs(Date.now() / 1000 - timestamp) > toleranceSeconds) return false;

  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(`${timestamp}.${payload}`));
  const expected = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return (parts.v1 || []).some((v) => safeEqual(v, expected));
}