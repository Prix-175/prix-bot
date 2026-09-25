/* Prix owner ke private page aur session checks. Sirf server par chalta hai. */
import { getSession, isPlatformOwner, previewMode } from "./discord-auth";
import type { NextRequest } from "next/server";
export const OWNER_COOKIE = "prix_owner_session";
const life = 8 * 60 * 60;
const hex = (bytes: Uint8Array) => Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
const equal = (a: string, b: string) => {
  if (!a || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};
async function sign(value: string) {
  const secret = process.env.OWNER_SESSION_SECRET ?? "";
  if (secret.length < 32) return "";
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), {
    name: "HMAC",
    hash: "SHA-256"
  }, false, ["sign"]);
  return hex(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value))));
}
export function ownerAuthConfigured() {
  const key = process.env.OWNER_ACCESS_KEY ?? "",
    secret = process.env.OWNER_SESSION_SECRET ?? "";
  return key.length >= 24 && secret.length >= 32 && !key.startsWith("replace-with-") && !secret.startsWith("replace-with-");
}
export function validOwnerAccessKey(value: string) {
  return ownerAuthConfigured() && equal(value, process.env.OWNER_ACCESS_KEY ?? "");
}
export async function createOwnerSession() {
  const expires = Math.floor(Date.now() / 1000) + life,
    payload = `owner.${expires}`;
  return {
    value: `${payload}.${await sign(payload)}`,
    maxAge: life
  };
}
export async function isOwnerRequest(request: NextRequest) {
  if ((await previewMode(request)) !== "owner") return false;
  if (isPlatformOwner(await getSession(request))) return true;
  if (process.env.ENABLE_LOCAL_OWNER_ACCESS !== "true" || !["localhost", "127.0.0.1", "[::1]"].includes(new URL(request.url).hostname) || !ownerAuthConfigured()) return false;
  const parts = (request.cookies.get(OWNER_COOKIE)?.value ?? "").split(".");
  const expiry = Number(parts[1]);
  if (parts.length !== 3 || parts[0] !== "owner" || !Number.isSafeInteger(expiry) || expiry <= Math.floor(Date.now() / 1000) || expiry > Math.floor(Date.now() / 1000) + life + 60) return false;
  return equal(parts[2], await sign(`${parts[0]}.${parts[1]}`));
}
export function sameOrigin(request: NextRequest) {
  return request.headers.get("origin") === new URL(request.url).origin;
}
export const ownerCookieOptions = (maxAge: number) => ({
  httpOnly: true,
  sameSite: "strict" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge
});
