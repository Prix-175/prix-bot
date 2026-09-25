/* /api/auth/preview request ka server route. Browser ko sirf allowed data ka reply milta hai. */
import { readJsonBounded } from '@/server/request-body';
import { connectionFailure } from '@/server/connection-errors';
import { NextRequest, NextResponse } from 'next/server';
import { getRawSession, isPlatformOwner, previewMode, PREVIEW_COOKIE, seal, sessionCookieOptions } from '@/server/discord-auth';
import { sameOrigin } from '@/server/owner-auth';
export async function GET(request: NextRequest) {
  const raw = await getRawSession(request);
  if (!isPlatformOwner(raw)) return NextResponse.json({
    available: false
  }, {
    headers: {
      'cache-control': 'no-store'
    }
  });
  return NextResponse.json({
    available: true,
    mode: await previewMode(request, raw)
  }, {
    headers: {
      'cache-control': 'no-store'
    }
  });
}
export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({
    error: 'Cross-origin request rejected.'
  }, {
    status: 403
  });
  const raw = await getRawSession(request);
  if (!isPlatformOwner(raw)) return NextResponse.json({
    error: 'Owner sign-in required.'
  }, {
    status: 403
  });
  let mode;
  try {
    mode = (await readJsonBounded(request, 100)).mode;
  } catch (error) {
    const f = connectionFailure(error, crypto.randomUUID());
    return NextResponse.json(f.body, {
      status: f.status,
      headers: f.headers
    });
  }
  if (!['owner', 'member', 'guest'].includes(mode)) return NextResponse.json({
    error: 'Invalid preview mode.'
  }, {
    status: 400
  });
  const response = NextResponse.json({
    mode
  }, {
    headers: {
      'cache-control': 'no-store'
    }
  });
  response.cookies.set(PREVIEW_COOKIE, mode === 'owner' ? '' : await seal({
    userId: raw!.user.id,
    mode,
    expires: Math.min(raw!.expires, Date.now() + 3600000)
  }), sessionCookieOptions(mode === 'owner' ? 0 : 3600));
  return response;
}
