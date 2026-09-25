/* public api: dashboard ke server-side checks aur helpers. */
import { NextResponse } from 'next/server';
import { prixApiRequest } from './prix-api';
import { connectionFailure } from './connection-errors';
export async function publicApi(path: string) {
  const requestId = crypto.randomUUID();
  try {
    const result = await prixApiRequest(path, {
      requestId,
      actorId: 'public-website'
    });
    return NextResponse.json(result.data, {
      status: result.status,
      headers: {
        'cache-control': 'no-store'
      }
    });
  } catch (error) {
    const failure = connectionFailure(error, requestId);
    return NextResponse.json(failure.body, {
      status: failure.status,
      headers: failure.headers
    });
  }
}
