/* Discord login, encrypted session aur current user ka code. Sirf server par chalta hai. */
import { NextRequest } from "next/server";
import { ConnectionError, retrySeconds, discordTransportError } from "./connection-errors";
import { prixApiRequest } from "./prix-api";
export const SESSION_COOKIE = "prix_discord_session";
export const STATE_COOKIE = "prix_oauth_state";
export type DiscordSession = {
  token: string;
  expires: number;
  user: {
    id: string;
    username: string;
    avatar?: string;
  };
  preview?: "member";
};
export type DiscordGuild = {
  id: string;
  name: string;
  icon: string | null;
  owner: boolean;
  permissions: string;
};
const encode = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
const decode = (s: string) => Uint8Array.from(atob(s.replaceAll("-", "+").replaceAll("_", "/")), c => c.charCodeAt(0));
async function key() {
  const secret = process.env.OWNER_SESSION_SECRET ?? "";
  if (secret.length < 32 || secret.startsWith("replace-with-")) throw new Error("Session secret is not configured.");
  return crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret)), "AES-GCM", false, ["encrypt", "decrypt"]);
}
export async function seal(value: unknown) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({
    name: "AES-GCM",
    iv
  }, await key(), new TextEncoder().encode(JSON.stringify(value)));
  return `${encode(iv)}.${encode(new Uint8Array(ciphertext))}`;
}
export async function unseal(value: string): Promise<unknown> {
  try {
    if (!value || value.length > 8192) return null;
    const parts = value.split(".");
    if (parts.length !== 2) return null;
    const [iv, encrypted] = parts;
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({
      name: "AES-GCM",
      iv: decode(iv)
    }, await key(), decode(encrypted))));
  } catch {
    return null;
  }
}
export const sessionCookieOptions = (maxAge: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: (process.env.DISCORD_REDIRECT_URI ?? "").startsWith("https:"),
  path: "/",
  maxAge
});
export function discordConfigured() {
  return /^\d{17,20}$/.test(process.env.CLIENT_ID ?? "") && !!process.env.DISCORD_CLIENT_SECRET && !!process.env.DISCORD_REDIRECT_URI && (process.env.OWNER_SESSION_SECRET?.length ?? 0) >= 32;
}
export async function getRawSession(request: NextRequest): Promise<DiscordSession | null> {
  const session = (await unseal(request.cookies.get(SESSION_COOKIE)?.value ?? "")) as DiscordSession | null;
  return session && /^\d{17,20}$/.test(session.user?.id ?? "") && typeof session.token === "string" && session.expires > Date.now() ? session : null;
}
export const PREVIEW_COOKIE = "prix_view_as";
export async function previewMode(request: NextRequest, raw?: DiscordSession | null): Promise<"owner" | "member" | "guest"> {
  const session = raw === undefined ? await getRawSession(request) : raw;
  if (!session || session.user.id !== process.env.OWNER_USER_ID) return "owner";
  const p = (await unseal(request.cookies.get(PREVIEW_COOKIE)?.value ?? "")) as {
    userId?: string;
    expires?: number;
    mode?: string;
  } | null;
  if (p?.userId !== session.user.id || !p.expires || p.expires <= Date.now() || p.expires > Date.now() + 3600000) return "owner";
  return p.mode === "member" || p.mode === "guest" ? p.mode : "owner";
}
export async function getSession(request: NextRequest): Promise<DiscordSession | null> {
  const raw = await getRawSession(request);
  const mode = await previewMode(request, raw);
  return mode === "guest" ? null : raw && mode === "member" ? {
    ...raw,
    preview: "member"
  } : raw;
}
export function isPlatformOwner(session: DiscordSession | null) {
  return !!session && !session.preview && session.user.id === process.env.OWNER_USER_ID;
}
export async function discordGet<T>(session: Pick<DiscordSession, "token">, path: string): Promise<T> {
  try {
    const response = await fetch(`https://discord.com/api/v10${path}`, {
      headers: {
        authorization: `Bearer ${session.token}`,
        accept: "application/json",
        "user-agent": "PrixDashboard/3.0"
      },
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(12000)
    });
    if (response.status >= 300 && response.status < 400) {
      await response.body?.cancel().catch(() => {});
      throw new ConnectionError("DISCORD_UNEXPECTED_REDIRECT", "Discord returned an unexpected redirect. Sign in again.", 502);
    }
    if (!response.ok) {
      await response.body?.cancel().catch(() => {});
      if (response.status === 401) throw new ConnectionError("DISCORD_SESSION_EXPIRED", "Discord login expired. Sign in again.", 401);
      if (response.status === 429) throw new ConnectionError("DISCORD_RATE_LIMITED", "Discord is temporarily limiting server checks. Wait a few seconds and retry.", 429, retrySeconds(response.headers.get("retry-after")));
      if (response.status === 403 || response.status === 404) throw new ConnectionError("DISCORD_ACCESS_DENIED", "Discord could not verify your server permissions. Sign in again or ask a server administrator.", 403);
      throw new ConnectionError("DISCORD_UNAVAILABLE", "Discord is temporarily unavailable. Retry shortly.", 503, 3);
    }
    try {
      return (await response.json()) as T;
    } catch {
      throw new ConnectionError("DISCORD_INVALID_RESPONSE", "Discord returned an unreadable account response. Retry shortly.", 502, 3);
    }
  } catch (error) {
    if (error instanceof ConnectionError) throw error;
    throw discordTransportError(error);
  }
}
type GuildEntry = {
  expires: number;
  rows?: DiscordGuild[];
  pending?: Promise<DiscordGuild[]>;
  blocked?: ConnectionError;
};
const guildCache = new Map<string, GuildEntry>();
const GUILD_READ_TTL_MS = 15_000;
async function sessionCacheKey(session: DiscordSession) {
  return encode(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${session.user.id}:${session.token}`))));
}
export async function forgetGuilds(session: DiscordSession) {
  guildCache.delete(await sessionCacheKey(session));
}
async function fetchGuilds(session: DiscordSession) {
  const result: DiscordGuild[] = [];
  for (let page = 0; page < 10; page++) {
    const rows = await discordGet<DiscordGuild[]>(session, `/users/@me/guilds?limit=200${result.length ? `&after=${result.at(-1)!.id}` : ""}`);
    if (!Array.isArray(rows)) throw new ConnectionError("DISCORD_INVALID_RESPONSE", "Discord returned an unexpected server list. Retry shortly.");
    result.push(...rows);
    if (rows.length < 200) break;
  }
  return result;
}
export async function userGuilds(session: DiscordSession, {
  fresh = false
} = {}) {
  const cacheKey = await sessionCacheKey(session);
  const now = Date.now();
  const cached = guildCache.get(cacheKey);
  if (cached?.blocked && cached.expires > now) throw cached.blocked;
  // Only parsed JSON is shared. Never cache Response objects or body streams.
  // One in-flight check serves concurrent settings/catalog/session requests.
  if (cached?.pending) return cached.pending;
  if (!fresh && cached?.rows && cached.expires > now) return cached.rows;
  for (const [key, entry] of guildCache) if (!entry.pending && entry.expires <= now) guildCache.delete(key);
  if (guildCache.size >= 256) guildCache.delete(guildCache.keys().next().value!);
  const entry: GuildEntry = {
    expires: 0
  };
  const pending = fetchGuilds(session).then(rows => {
    entry.rows = rows;
    entry.expires = Math.min(Date.now() + GUILD_READ_TTL_MS, session.expires);
    return rows;
  }).catch(error => {
    // Never fall back to stale permission data after a failed fresh check.
    if (error instanceof ConnectionError && error.code === "DISCORD_RATE_LIMITED") {
      entry.blocked = error;
      entry.expires = Date.now() + (error.retryAfter ?? 5) * 1000;
    } else if (guildCache.get(cacheKey) === entry) guildCache.delete(cacheKey);
    throw error;
  }).finally(() => {
    delete entry.pending;
  });
  entry.pending = pending;
  guildCache.set(cacheKey, entry);
  return pending;
}
export function managesGuild(guild: DiscordGuild) {
  const permissions = BigInt(guild.permissions || "0");
  return guild.owner || (permissions & BigInt(8)) === BigInt(8) || (permissions & BigInt(32)) === BigInt(32);
}
export async function canManageGuild(session: DiscordSession, guildId: string, options = {
  fresh: false
}) {
  const guild = (await userGuilds(session, options)).find(g => g.id === guildId);
  if (!guild) return false;
  if (managesGuild(guild)) return true;
  // Only explicit delegation grants moderators dashboard access. Never trust browser role IDs.
  const response = await prixApiRequest(`/v1/guilds/${guildId}/settings`, {
    actorId: session.user.id
  });
  if (response.status !== 200) return false;
  const settings = response.data as {
    dashboard?: {
      managerRoleIds?: string[];
    };
  };
  const allowed = settings.dashboard?.managerRoleIds ?? [];
  if (!allowed.length) return false;
  const member = await discordGet<{
    roles: string[];
  }>(session, `/users/@me/guilds/${guildId}/member`);
  return allowed.some(role => role !== guildId && member.roles.includes(role));
}
