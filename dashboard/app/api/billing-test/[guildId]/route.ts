/* /api/billing-test/[guildId] request ka server route. Browser ko sirf allowed data ka reply milta hai. */
import { getSession, isPlatformOwner } from "@/server/discord-auth";
import { NextRequest, NextResponse } from "next/server";
import { dashboardProxy } from "@/server/dashboard-proxy";
export async function POST(request: NextRequest, context: {
  params: Promise<{
    guildId: string;
  }>;
}) {
  const session = await getSession(request);
  if (!isPlatformOwner(session)) return NextResponse.json({
    error: 'Checkout preview is private to the Prix owner.'
  }, {
    status: 403
  });
  const {
    guildId
  } = await context.params;
  if (!/^\d{17,20}$/.test(guildId)) return NextResponse.json({
    error: "Invalid server."
  }, {
    status: 400
  });
  return dashboardProxy(request, `/v1/guilds/${guildId}/billing/test`, "POST", guildId);
}
