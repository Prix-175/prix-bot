/* /api/owner/session request ka server route. Browser ko sirf allowed data ka reply milta hai. */
import { readJsonBounded } from '@/server/request-body';
import { connectionFailure } from '@/server/connection-errors';
import { NextRequest, NextResponse } from "next/server";
import { OWNER_COOKIE, createOwnerSession, isOwnerRequest, ownerAuthConfigured, ownerCookieOptions, validOwnerAccessKey, sameOrigin } from "@/server/owner-auth";
export const dynamic = "force-dynamic";
let attempts = 0,
  resetAt = 0;
export async function GET(request: NextRequest) {
  return NextResponse.json({
    authenticated: await isOwnerRequest(request),
    configured: ownerAuthConfigured()
  }, {
    headers: {
      "cache-control": "no-store"
    }
  });
}
export async function POST(request: NextRequest) {
  if (process.env.ENABLE_LOCAL_OWNER_ACCESS !== "true" || !["localhost", "127.0.0.1", "[::1]"].includes(new URL(request.url).hostname)) return NextResponse.json({
    error: "Sign in with Discord."
  }, {
    status: 403
  });
  if (!sameOrigin(request)) return NextResponse.json({
    error: "Cross-origin request rejected."
  }, {
    status: 403
  });
  if (!ownerAuthConfigured()) return NextResponse.json({
    error: "Set OWNER_ACCESS_KEY and OWNER_SESSION_SECRET in the root .env, then restart Prix."
  }, {
    status: 503
  });
  if (Date.now() > resetAt) {
    attempts = 0;
    resetAt = Date.now() + 60_000;
  }
  if (++attempts > 10) return NextResponse.json({
    error: "Too many login attempts. Wait one minute."
  }, {
    status: 429
  });
  let body;
  try {
    body = await readJsonBounded(request, 1024);
  } catch (error) {
    const f = connectionFailure(error, crypto.randomUUID());
    return NextResponse.json(f.body, {
      status: f.status,
      headers: f.headers
    });
  }
  if (!validOwnerAccessKey(typeof body.accessKey === "string" ? body.accessKey : "")) return NextResponse.json({
    error: "Owner access key is incorrect. Use OWNER_ACCESS_KEY, not the bot token."
  }, {
    status: 401
  });
  attempts = 0;
  const session = await createOwnerSession(),
    response = NextResponse.json({
      authenticated: true
    });
  response.cookies.set(OWNER_COOKIE, session.value, ownerCookieOptions(session.maxAge));
  return response;
}
export async function DELETE(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({
    error: "Cross-origin request rejected."
  }, {
    status: 403
  });
  const response = NextResponse.json({
    authenticated: false
  });
  response.cookies.set(OWNER_COOKIE, "", ownerCookieOptions(0));
  return response;
}
