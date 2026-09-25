/* /api/guild-activity/[guildId] request ka server route. Browser ko sirf allowed data ka reply milta hai. */
import { NextRequest, NextResponse } from 'next/server';
import { dashboardProxy } from '@/server/dashboard-proxy';
export async function GET(request: NextRequest, {
  params
}: {
  params: Promise<{
    guildId: string;
  }>;
}) {
  const {
    guildId
  } = await params;
  if (!/^\d{17,20}$/.test(guildId)) return NextResponse.json({
    error: 'Invalid server.'
  }, {
    status: 400
  });
  return dashboardProxy(request, `/v1/guilds/${guildId}/activity${request.nextUrl.search}`, 'GET', guildId);
}
