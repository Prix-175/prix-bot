import {FREE_ACCESS_MODE} from "../../../../shared/src/access-mode.js";
import FreeAccess from "@/components/prix/free-access";
import {headers} from 'next/headers';
import {NextRequest} from 'next/server';
import {isOwnerRequest} from '@/server/owner-auth';
import {redirect} from 'next/navigation';
import SubscriptionGrants from '@/components/owner/subscription-grants';
export default async function Page(){
 const request=new NextRequest('http://localhost/owner/subscriptions',{headers:await headers()});
 if(!await isOwnerRequest(request))redirect('/owner');
 if(FREE_ACCESS_MODE)return <FreeAccess/>;
 return <SubscriptionGrants/>;
}
