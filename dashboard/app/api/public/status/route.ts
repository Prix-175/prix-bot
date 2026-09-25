/* /api/public/status request ka server route. Browser ko sirf allowed data ka reply milta hai. */
import { publicApi } from '@/server/public-api';
export async function GET() {
  return publicApi('/v1/public/status');
}
