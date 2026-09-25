import {NextRequest} from 'next/server';
import {dashboardProxy} from '@/server/dashboard-proxy';
export async function GET(request:NextRequest){return dashboardProxy(request,'/v1/owner/operations');}
