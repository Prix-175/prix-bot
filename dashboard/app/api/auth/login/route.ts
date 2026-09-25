/* /api/auth/login request ka server route. Browser ko sirf allowed data ka reply milta hai. */
import { safeReturnPath } from "@/server/return-path";
import { NextRequest, NextResponse } from "next/server";
import { discordConfigured, seal, STATE_COOKIE, sessionCookieOptions } from "@/server/discord-auth";
export async function GET(request: NextRequest) {
  if (!discordConfigured()) return NextResponse.json({
    error: "Add DISCORD_CLIENT_SECRET and DISCORD_REDIRECT_URI to .env, then restart Prix."
  }, {
    status: 503
  });
  // OAuth state cookies are host-only. Move to the callback's configured origin
  // BEFORE setting a cookie, even if the user clicked Vite's 127.0.0.1 link.
  const canonical = new URL("/api/auth/login", process.env.DISCORD_REDIRECT_URI!);
  canonical.searchParams.set("next", safeReturnPath(request.nextUrl.searchParams.get("next")));
  if (new URL(request.url).origin !== canonical.origin) return NextResponse.redirect(canonical);
  const state = crypto.randomUUID();
  const url = new URL("https://discord.com/oauth2/authorize");
  url.search = new URLSearchParams({
    client_id: process.env.CLIENT_ID!,
    redirect_uri: process.env.DISCORD_REDIRECT_URI!,
    response_type: "code",
    scope: "identify guilds guilds.members.read",
    state
  }).toString();
  const response = NextResponse.redirect(url);
  response.headers.set("cache-control", "no-store");
  response.cookies.set(STATE_COOKIE, await seal({
    state,
    next: safeReturnPath(request.nextUrl.searchParams.get("next")),
    expires: Date.now() + 600000
  }), sessionCookieOptions(600));
  return response;
}
