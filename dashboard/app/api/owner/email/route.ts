/* /api/owner/email request ka server route. Browser ko sirf allowed data ka reply milta hai. */
import { NextRequest } from 'next/server';
import { dashboardProxy } from '@/server/dashboard-proxy';
export const GET = (r: NextRequest) => dashboardProxy(r, '/v1/owner/email');
export const POST = (r: NextRequest) => dashboardProxy(r, '/v1/owner/email', 'POST');
