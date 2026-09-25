// Liveness only. Discord/database status remains on the existing status page.
export const dynamic = 'force-dynamic';
export function GET() {
  return Response.json({status:'ok', service:'prix-dashboard'}, {headers:{'cache-control':'no-store'}});
}
