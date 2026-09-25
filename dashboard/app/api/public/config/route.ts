/* /api/public/config request ka server route. Browser ko sirf allowed data ka reply milta hai. */
import { NextResponse } from 'next/server';
import { publicRuntime } from '../../../../../shared/src/public-contact.js';
export const dynamic = 'force-dynamic';
export function GET() {
  return NextResponse.json(publicRuntime(process.env), {
    headers: {
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff'
    }
  });
}
