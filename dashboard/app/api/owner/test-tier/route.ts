/* /api/owner/test-tier request ka server route. Browser ko sirf allowed data ka reply milta hai. */
import { NextRequest, NextResponse } from 'next/server';
import { getSession, isPlatformOwner, canManageGuild } from '@/server/discord-auth';
import { dashboardProxy } from '@/server/dashboard-proxy';
import { connectionFailure } from '@/server/connection-errors';
export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request);
    if (!isPlatformOwner(session)) return NextResponse.json({
      error: 'Owner access required.'
    }, {
      status: 403
    });
    const id = process.env.TEST_GUILD_ID ?? '';
    if (!/^\d{17,20}$/.test(id) || !(await canManageGuild(session!, id, {
      fresh: true
    }))) return NextResponse.json({
      error: 'Choose a TEST_GUILD_ID you can manage.'
    }, {
      status: 403
    });
    return dashboardProxy(request, '/v1/owner/test-tier', 'POST');
  } catch (e) {
    const f = connectionFailure(e, crypto.randomUUID());
    return NextResponse.json(f.body, {
      status: f.status,
      headers: f.headers
    });
  }
}
