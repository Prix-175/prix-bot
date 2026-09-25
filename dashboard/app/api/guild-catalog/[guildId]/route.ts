/* /api/guild-catalog/[guildId] request ka server route. Browser ko sirf allowed data ka reply milta hai. */
import { NextRequest, NextResponse } from "next/server";
import { dashboardProxy } from "@/server/dashboard-proxy";
export async function GET(request: NextRequest, context: {
  params: Promise<{
    guildId: string;
  }>;
}) {
  const {
    guildId
  } = await context.params;
  if (!/^\d{17,20}$/.test(guildId)) return NextResponse.json({
    error: "Invalid server."
  }, {
    status: 400
  });
  return dashboardProxy(request, `/v1/guilds/${guildId}/catalog`, "GET", guildId);
}
