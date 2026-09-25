/* /api/invite/[guildId] request ka server route. Browser ko sirf allowed data ka reply milta hai. */
import { NextRequest, NextResponse } from 'next/server';
import { requireGuild } from '@/server/guild-access';
import { connectionFailure } from '@/server/connection-errors';
export async function GET(request: NextRequest, {
  params
}: {
  params: Promise<{
    guildId: string;
  }>;
}) {
  try {
    const {
      guildId
    } = await params;
    await requireGuild(request, guildId);
    const url = new URL('https://discord.com/oauth2/authorize');
    // Explicit bot permissions; never request Administrator.
    const permissions = [BigInt(1) << BigInt(1), BigInt(1) << BigInt(2), BigInt(1) << BigInt(4), BigInt(1) << BigInt(10), BigInt(1) << BigInt(11), BigInt(1) << BigInt(13), BigInt(1) << BigInt(14), BigInt(1) << BigInt(15), BigInt(1) << BigInt(16), BigInt(1) << BigInt(28), BigInt(1) << BigInt(40)].reduce((a, b) => a | b, BigInt(0));
    url.search = new URLSearchParams({
      client_id: process.env.CLIENT_ID!,
      scope: 'bot applications.commands',
      permissions: String(permissions),
      guild_id: guildId,
      disable_guild_select: 'true'
    }).toString();
    return NextResponse.redirect(url);
  } catch (e) {
    const f = connectionFailure(e, crypto.randomUUID());
    return NextResponse.json(f.body, {
      status: f.status,
      headers: f.headers
    });
  }
}
