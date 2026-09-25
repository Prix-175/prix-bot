/* /api/guild-settings/[guildId] request ka server route. Browser ko sirf allowed data ka reply milta hai. */
import { NextRequest, NextResponse } from "next/server";
import { dashboardProxy } from "@/server/dashboard-proxy";
export const dynamic = "force-dynamic";
async function route(request: NextRequest, context: {
  params: Promise<{
    guildId: string;
  }>;
}, method: "GET" | "PUT") {
  const {
    guildId
  } = await context.params;
  if (!/^\d{17,20}$/.test(guildId) || guildId === "123456789012345678") return NextResponse.json({
    error: "Set your real TEST_GUILD_ID in .env and restart Prix."
  }, {
    status: 400
  });
  return dashboardProxy(request, `/v1/guilds/${guildId}/settings`, method, guildId);
}
export const GET = (request: NextRequest, context: {
  params: Promise<{
    guildId: string;
  }>;
}) => route(request, context, "GET");
export const PUT = (request: NextRequest, context: {
  params: Promise<{
    guildId: string;
  }>;
}) => route(request, context, "PUT");
