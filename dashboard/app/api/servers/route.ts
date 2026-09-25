/* /api/servers request ka server route. Browser ko sirf allowed data ka reply milta hai. */
import { NextRequest, NextResponse } from 'next/server';
import { getSession, userGuilds, managesGuild, canManageGuild } from '@/server/discord-auth';
import { prixApiRequest } from '@/server/prix-api';
import { botDiscord } from '@/server/bot-discord';
import { connectionFailure } from '@/server/connection-errors';
export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request);
    if (!session) return NextResponse.json({
      error: 'Sign in with Discord.',
      code: 'LOGIN_REQUIRED'
    }, {
      status: 401
    });
    const all = await userGuilds(session),
      guilds = all.filter(managesGuild),
      rows: any[] = [];
    const remaining = all.filter(g => !managesGuild(g));
    if (remaining.length) {
      const response = await prixApiRequest('/v1/directory/delegated', {
        method: 'POST',
        actorId: session.user.id,
        body: {
          guildIds: remaining.map(g => g.id)
        }
      });
      if (response.status === 200) {
        const ids = new Set((response.data as {
          guildIds: string[];
        }).guildIds);
        for (const g of remaining.filter(g => ids.has(g.id))) if (await canManageGuild(session, g.id)) guilds.push(g);
      }
    }

    // Only this user's manageable servers are queried; never expose the bot's global guild list.
    for (let i = 0; i < guilds.length; i += 4) rows.push(...(await Promise.all(guilds.slice(i, i + 4).map(async g => {
      try {
        const bot = await botDiscord(`/guilds/${g.id}?with_counts=true`);
        return {
          id: g.id,
          name: g.name,
          icon: g.icon,
          manager: managesGuild(g),
          installed: !!bot,
          members: bot?.approximate_member_count ?? null,
          online: bot?.approximate_presence_count ?? null
        };
      } catch (e) {
        return {
          id: g.id,
          name: g.name,
          icon: g.icon,
          manager: managesGuild(g),
          installed: null,
          error: 'Could not verify Prix. Retry.'
        };
      }
    }))));
    return NextResponse.json({
      servers: rows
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
