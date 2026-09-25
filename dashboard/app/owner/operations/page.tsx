import {headers} from 'next/headers';
import {NextRequest} from 'next/server';
import {isOwnerRequest} from '@/server/owner-auth';
import {redirect} from 'next/navigation';
import Operations from '@/components/owner/operations';
export default async function Page(){const h=await headers();const req=new NextRequest('http://localhost/owner/operations',{headers:h});if(!await isOwnerRequest(req))redirect('/owner');return <Operations/>;}
