const JWKS_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

const AZUSHOP_ISSUER = "azushop";
const AZUSHOP_PUBLIC_KEY_PEM = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAFOuRIey5u4I4jwzx6+qyYQ7DIdjODA2qXq4i2W10Pw0=
-----END PUBLIC KEY-----`;

interface Jwk extends JsonWebKey {
  kid: string;
}

let cachedKeys: { byKid: Map<string, CryptoKey>; expiresAt: number } | null = null;
let cachedAzushopKey: CryptoKey | null = null;

function bytes(value: string): Uint8Array {
  const pad = "=".repeat((4 - (value.length % 4)) % 4);
  const b64 = (value + pad).replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

function jsonPart(part: string): Record<string, unknown> {
  return JSON.parse(new TextDecoder().decode(bytes(part))) as Record<string, unknown>;
}

function pemToBinary(pem: string): Uint8Array {
  const lines = pem
    .replace(/-----BEGIN PUBLIC KEY-----/g, "")
    .replace(/-----END PUBLIC KEY-----/g, "")
    .replace(/\s/g, "");
  return bytes(lines);
}

async function azushopPublicKey(): Promise<CryptoKey | null> {
  if (cachedAzushopKey) return cachedAzushopKey;
  try {
    const der = Uint8Array.from(pemToBinary(AZUSHOP_PUBLIC_KEY_PEM));
    cachedAzushopKey = await crypto.subtle.importKey(
      "spki",
      der,
      { name: "Ed25519" },
      false,
      ["verify"],
    );
    return cachedAzushopKey;
  } catch {
    return null;
  }
}

async function keyFor(kid: string): Promise<CryptoKey | null> {
  const now = Date.now();
  if (!cachedKeys || cachedKeys.expiresAt < now) {
    const response = await fetch(JWKS_URL);
    if (!response.ok) return null;
    const body = (await response.json()) as { keys?: Jwk[] };
    const byKid = new Map<string, CryptoKey>();
    for (const jwk of body.keys ?? []) {
      if (!jwk.kid) continue;
      const key = await crypto.subtle.importKey(
        "jwk",
        { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256" },
        { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
        false,
        ["verify"],
      );
      byKid.set(jwk.kid, key);
    }
    cachedKeys = { byKid, expiresAt: now + 60 * 60 * 1000 };
  }
  return cachedKeys.byKid.get(kid) ?? null;
}

export async function verifyAzushopToken(token: string): Promise<boolean> {
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  let header: Record<string, unknown>;
  let payload: Record<string, unknown>;
  try {
    header = jsonPart(parts[0]);
    payload = jsonPart(parts[1]);
  } catch {
    return false;
  }
  if (header.alg !== "EdDSA") return false;
  if (payload.iss !== AZUSHOP_ISSUER) return false;
  const aud = payload.aud;
  const audienceOk =
    aud === "access_token_user" ||
    (Array.isArray(aud) && aud.includes("access_token_user"));
  if (!audienceOk) return false;
  const now = Math.floor(Date.now() / 1000);
  if (typeof payload.sub !== "string" || payload.sub.length === 0) return false;
  if (typeof payload.exp !== "number" || payload.exp <= now) return false;
  const key = await azushopPublicKey();
  if (!key) return false;
  const data = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const signature = bytes(parts[2]);
  return crypto.subtle.verify("Ed25519", key, signature as BufferSource, data as BufferSource);
}

export async function verifyFirebaseToken(token: string, projectId: string): Promise<boolean> {
  const parts = token.split(".");
  if (parts.length !== 3 || !projectId) return false;
  let header: Record<string, unknown>;
  let payload: Record<string, unknown>;
  try {
    header = jsonPart(parts[0]);
    payload = jsonPart(parts[1]);
  } catch {
    return false;
  }
  if (header.alg !== "RS256" || typeof header.kid !== "string") return false;
  const now = Math.floor(Date.now() / 1000);
  if (payload.aud !== projectId) return false;
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) return false;
  if (typeof payload.sub !== "string" || payload.sub.length === 0) return false;
  if (typeof payload.exp !== "number" || payload.exp <= now) return false;
  if (typeof payload.iat !== "number" || payload.iat > now + 60) return false;
  const key = await keyFor(header.kid);
  if (!key) return false;
  const data = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const signature = bytes(parts[2]);
  return crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    key,
    signature as BufferSource,
    data as BufferSource,
  );
}

export async function verifyAccessToken(token: string, projectId: string): Promise<boolean> {
  if (await verifyAzushopToken(token)) return true;
  return verifyFirebaseToken(token, projectId);
}