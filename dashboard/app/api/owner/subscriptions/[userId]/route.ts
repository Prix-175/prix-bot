import {NextRequest,NextResponse} from 'next/server';
import {dashboardProxy} from '@/server/dashboard-proxy';
export async function GET(request:NextRequest,{params}:{params:Promise<{userId:string}>}){
 const {userId}=await params;
 if(!/^\d{17,20}$/.test(userId))return NextResponse.json({error:'Invalid Discord user ID.'},{status:400});
 return dashboardProxy(request,'/v1/owner/subscriptions/'+userId);
}
