/* /api/auth/callback request ka server route. Browser ko sirf allowed data ka reply milta hai. */
import { safeReturnPath } from "@/server/return-path";
import { NextRequest, NextResponse } from "next/server";
import { discordGet, seal, unseal, STATE_COOKIE, SESSION_COOKIE, sessionCookieOptions } from "@/server/discord-auth";
import { ConnectionError, connectionFailure, discordTransportError } from "@/server/connection-errors";
export async function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/", process.env.DISCORD_REDIRECT_URI ?? request.url));
  response.cookies.set(STATE_COOKIE, "", sessionCookieOptions(0));
  response.headers.set("cache-control", "no-store");
  try {
    const state = (await unseal(request.cookies.get(STATE_COOKIE)?.value ?? "")) as {
      state: string;
      expires: number;
      next?: string;
    } | null;
    const code = request.nextUrl.searchParams.get("code");
    if (!state || state.expires < Date.now() || state.state !== request.nextUrl.searchParams.get("state") || !code) throw new ConnectionError("OAUTH_STATE_INVALID", "Discord login state is missing or expired.", 400);
    const tokenResponse = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      redirect: "manual",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        accept: "application/json",
        "user-agent": "PrixDashboard/3.0"
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        client_id: process.env.CLIENT_ID!,
        client_secret: process.env.DISCORD_CLIENT_SECRET!,
        redirect_uri: process.env.DISCORD_REDIRECT_URI!
      }),
      signal: AbortSignal.timeout(12000)
    }).catch(error => {
      throw discordTransportError(error);
    });
    if (!tokenResponse.ok) {
      await tokenResponse.body?.cancel().catch(() => {});
      throw new ConnectionError("OAUTH_EXCHANGE_FAILED", "Discord could not complete sign-in. Check the client secret and redirect URL.", 401);
    }
    const token = (await tokenResponse.json()) as {
      access_token: string;
      expires_in: number;
    };
    if (!token.access_token || !Number.isFinite(token.expires_in) || token.expires_in <= 0) throw new ConnectionError("OAUTH_EXCHANGE_FAILED", "Discord returned an invalid session.", 401);
    const user = await discordGet<{
      id: string;
      username: string;
      avatar?: string;
    }>({
      token: token.access_token
    }, "/users/@me");
    response.headers.set("location", new URL(safeReturnPath(state.next), process.env.DISCORD_REDIRECT_URI ?? request.url).toString());
    const life = Math.min(3600, token.expires_in);
    response.cookies.set(SESSION_COOKIE, await seal({
      user: {
        id: user.id,
        username: user.username,
        avatar: user.avatar
      },
      token: token.access_token,
      expires: Date.now() + life * 1000
    }), sessionCookieOptions(life));
  } catch (error) {
    const failure = connectionFailure(error, crypto.randomUUID());
    const target = new URL("/", process.env.DISCORD_REDIRECT_URI ?? request.url);
    target.searchParams.set("login", "failed");
    target.searchParams.set("reason", failure.body.code);
    response.headers.set("location", target.toString());
    response.cookies.set(SESSION_COOKIE, "", sessionCookieOptions(0));
  }
  return response;
}
