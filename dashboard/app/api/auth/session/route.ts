/* /api/auth/session request ka server route. Browser ko sirf allowed data ka reply milta hai. */
import { NextRequest, NextResponse } from "next/server";
import { getRawSession, PREVIEW_COOKIE, STATE_COOKIE, getSession, isPlatformOwner, userGuilds, forgetGuilds, managesGuild, discordConfigured, SESSION_COOKIE, sessionCookieOptions } from "@/server/discord-auth";
import { sameOrigin, OWNER_COOKIE, ownerCookieOptions } from "@/server/owner-auth";
import { connectionFailure } from "@/server/connection-errors";
export async function GET(request: NextRequest) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({
    authenticated: false,
    configured: discordConfigured()
  }, {
    headers: {
      "cache-control": "no-store"
    }
  });
  try {
    const guilds = await userGuilds(session);
    return NextResponse.json({
      authenticated: true,
      user: session.user,
      isOwner: isPlatformOwner(session),
      guilds: guilds.map(g => ({
        id: g.id,
        name: g.name,
        icon: g.icon,
        manager: managesGuild(g)
      }))
    }, {
      headers: {
        "cache-control": "no-store"
      }
    });
  } catch (error) {
    const failure = connectionFailure(error, crypto.randomUUID());
    const response = NextResponse.json(failure.body, {
      status: failure.status,
      headers: failure.headers
    });
    if (failure.status === 401) response.cookies.set(SESSION_COOKIE, "", sessionCookieOptions(0));
    return response;
  }
}
export async function DELETE(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({
    error: "Request rejected."
  }, {
    status: 403
  });
  const session = await getRawSession(request);
  if (session) await forgetGuilds(session);
  const response = NextResponse.json({
    authenticated: false
  }, {
    headers: {
      "cache-control": "no-store"
    }
  });
  response.cookies.set(PREVIEW_COOKIE, "", sessionCookieOptions(0));
  response.cookies.set(STATE_COOKIE, "", sessionCookieOptions(0));
  response.cookies.set(OWNER_COOKIE, "", ownerCookieOptions(0));
  response.cookies.set(SESSION_COOKIE, "", sessionCookieOptions(0));
  return response;
}
