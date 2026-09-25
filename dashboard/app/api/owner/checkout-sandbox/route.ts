/* Local no-money checkout: owner session + private test guild permission dono chahiye. */
import { NextRequest, NextResponse } from 'next/server';
import { getSession, isPlatformOwner, canManageGuild } from '@/server/discord-auth';
import { dashboardProxy } from '@/server/dashboard-proxy';
import { connectionFailure } from '@/server/connection-errors';
export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request);
    if (!isPlatformOwner(session)) return NextResponse.json({error:'Owner access required.'},{status:403});
    const guildId = process.env.TEST_GUILD_ID ?? '';
    if (!/^\d{17,20}$/.test(guildId) || !await canManageGuild(session!, guildId, {fresh:true})) return NextResponse.json({error:'Access to the private test server is required.'},{status:403});
    return dashboardProxy(request,'/v1/owner/checkout-sandbox','POST');
  } catch (error) { const f=connectionFailure(error,crypto.randomUUID()); return NextResponse.json(f.body,{status:f.status,headers:f.headers}); }
}
