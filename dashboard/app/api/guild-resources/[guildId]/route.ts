/* /api/guild-resources/[guildId] request ka server route. Browser ko sirf allowed data ka reply milta hai. */
import { NextRequest, NextResponse } from 'next/server';
import { requireGuild } from '@/server/guild-access';
import { botDiscord, channelPermission } from '@/server/bot-discord';
import { discordGet, userGuilds } from '@/server/discord-auth';
import { ConnectionError, connectionFailure } from '@/server/connection-errors';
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
      } = await params,
      session = await requireGuild(request, guildId);
    const guild = await botDiscord(`/guilds/${guildId}?with_counts=true`);
    if (!guild) throw new ConnectionError('BOT_NOT_INSTALLED', 'Add Prix to this server, then check again.', 409);
    const [channels, roles, botMember, member] = await Promise.all([botDiscord(`/guilds/${guildId}/channels`), botDiscord(`/guilds/${guildId}/roles`), botDiscord(`/guilds/${guildId}/members/${process.env.CLIENT_ID}`), discordGet<any>(session, `/users/@me/guilds/${guildId}/member`)]);
    if (!channels || !roles || !botMember) throw new ConnectionError('BOT_ACCESS_DENIED', 'Prix cannot list channels in this server.', 403);
    const own = (await userGuilds(session)).find(g => g.id === guildId)!;
    const botBase = roles.filter((r: any) => r.id === guildId || botMember.roles.includes(r.id)).reduce((p: bigint, r: any) => p | BigInt(r.permissions), BigInt(0));
    const list = channels.filter((c: any) => [0, 5].includes(c.type) && channelPermission(own.owner ? '8' : own.permissions, member.roles, session.user.id, guildId, c, BigInt(1024)) && channelPermission(String(botBase), botMember.roles, process.env.CLIENT_ID!, guildId, c, BigInt(1024) | BigInt(2048))).map((c: any) => ({
      id: c.id,
      name: c.name
    }));
    return NextResponse.json({
      guild: {
        id: guild.id,
        name: guild.name,
        members: guild.approximate_member_count ?? null,
        online: guild.approximate_presence_count ?? null
      },
      channels: list
    }, {
      headers: {
        'cache-control': 'no-store'
      }
    });
  } catch (e) {
    const f = connectionFailure(e, crypto.randomUUID());
    return NextResponse.json(f.body, {
      status: f.status,
      headers: f.headers
    });
  }
}
