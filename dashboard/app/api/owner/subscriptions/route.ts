import {NextRequest} from 'next/server';
import {dashboardProxy} from '@/server/dashboard-proxy';
export function POST(request:NextRequest){return dashboardProxy(request,'/v1/owner/subscriptions','POST');}
