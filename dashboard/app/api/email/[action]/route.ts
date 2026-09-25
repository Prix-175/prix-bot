/* /api/email/[action] request ka server route. Browser ko sirf allowed data ka reply milta hai. */
import { readJsonBounded } from '@/server/request-body';
import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/server/discord-auth';
import { sameOrigin } from '@/server/owner-auth';
import { prixApiRequest } from '@/server/prix-api';
import { connectionFailure } from '@/server/connection-errors';
async function handle(request: NextRequest, context: {
  params: Promise<{
    action: string;
  }>;
}, method: 'GET' | 'POST') {
  const requestId = crypto.randomUUID();
  try {
    const {
      action
    } = await context.params;
    if (!['account', 'code', 'verify', 'preferences', 'support', 'unsubscribe'].includes(action) || method === 'GET' && action !== 'account' || method === 'POST' && action === 'account') return NextResponse.json({
      error: 'Not found.'
    }, {
      status: 404
    });
    if (method === 'POST' && !sameOrigin(request)) return NextResponse.json({
      error: 'Cross-origin request rejected.'
    }, {
      status: 403
    });
    const session = await getSession(request);
    if (!session && action !== 'unsubscribe') return NextResponse.json({
      error: 'Sign in with Discord to use email support.',
      code: 'LOGIN_REQUIRED'
    }, {
      status: 401
    });
    let body;
    if (method === 'POST') body = await readJsonBounded(request, 8000);
    const result = await prixApiRequest(action === 'support' ? '/v1/support' : '/v1/email/' + action, {
      method,
      body,
      requestId,
      actorId: session?.user.id ?? 'public-website'
    });
    return NextResponse.json(result.data, {
      status: result.status,
      headers: {
        'cache-control': 'no-store'
      }
    });
  } catch (error) {
    const f = connectionFailure(error, requestId);
    return NextResponse.json(f.body, {
      status: f.status
    });
  }
}
export const GET = (r: NextRequest, c: {
  params: Promise<{
    action: string;
  }>;
}) => handle(r, c, 'GET');
export const POST = (r: NextRequest, c: {
  params: Promise<{
    action: string;
  }>;
}) => handle(r, c, 'POST');
