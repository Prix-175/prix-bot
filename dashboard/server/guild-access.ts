/* User ko selected server manage karne ka access hai ya nahi, yeh check karta hai. */
import { NextRequest } from 'next/server';
import { getSession, canManageGuild } from './discord-auth';
import { sameOrigin } from './owner-auth';
import { ConnectionError } from './connection-errors';
export async function requireGuild(request: NextRequest, id: string, write = false) {
  if (!/^\d{17,20}$/.test(id)) throw new ConnectionError('INVALID_GUILD_ID', 'Invalid server.', 400);
  if (write && !sameOrigin(request)) throw new ConnectionError('CSRF_REJECTED', 'Cross-origin request rejected.', 403);
  const session = await getSession(request);
  if (!session) throw new ConnectionError('LOGIN_REQUIRED', 'Sign in with Discord.', 401);
  if (!(await canManageGuild(session, id, {
    fresh: write
  }))) throw new ConnectionError('GUILD_ACCESS_DENIED', 'Manage Server permission or delegated dashboard access is required.', 403);
  return session;
}
