/* Server list/resources ke liye Discord bot API se data leta hai. */
import { ConnectionError, discordTransportError, retrySeconds } from './connection-errors';
const cache = new Map<string, {
  until: number;
  pending: Promise<any>;
}>();
export async function botDiscord(path: string, fresh = false): Promise<any> {
  if (!process.env.BOT_TOKEN) throw new ConnectionError('BOT_CONFIG_MISSING', 'Prix connection is not configured.', 503);
  const existing = cache.get(path);
  if (!fresh && existing && existing.until > Date.now()) return existing.pending;
  const pending = (async () => {
    try {
      const r = await fetch('https://discord.com/api/v10' + path, {
        headers: {
          authorization: 'Bot ' + process.env.BOT_TOKEN,
          accept: 'application/json'
        },
        redirect: 'manual',
        signal: AbortSignal.timeout(12000)
      });
      if ([403, 404].includes(r.status)) return null;
      if (r.status === 429) throw new ConnectionError('DISCORD_RATE_LIMITED', 'Discord is limiting server checks. Retry shortly.', 429, retrySeconds(r.headers.get('retry-after')));
      if (!r.ok) throw new ConnectionError('BOT_DISCORD_UNAVAILABLE', 'Prix could not check this server with Discord.', 503);
      return await r.json();
    } catch (e) {
      cache.delete(path);
      if (e instanceof ConnectionError) throw e;
      throw discordTransportError(e);
    }
  })();
  if (cache.size > 500) cache.delete(cache.keys().next().value!);
  cache.set(path, {
    until: Date.now() + 15000,
    pending
  });
  return pending;
}
export function channelPermission(base: string, roles: string[], userId: string, guildId: string, channel: any, bit: bigint) {
  let p = BigInt(base || '0');
  if (p & BigInt(8)) return true;
  const rows = channel.permission_overwrites ?? [];
  const everyone = rows.find((o: any) => o.id === guildId);
  if (everyone) p = p & ~BigInt(everyone.deny) | BigInt(everyone.allow);
  let deny = BigInt(0),
    allow = BigInt(0);
  for (const o of rows) if (o.type === 0 && o.id !== guildId && roles.includes(o.id)) {
    deny |= BigInt(o.deny);
    allow |= BigInt(o.allow);
  }
  p = p & ~deny | allow;
  const user = rows.find((o: any) => o.type === 1 && o.id === userId);
  if (user) p = p & ~BigInt(user.deny) | BigInt(user.allow);
  return (p & bit) === bit;
}
