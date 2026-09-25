/* /api/owner/commands request ka server route. Browser ko sirf allowed data ka reply milta hai. */
import { NextRequest } from "next/server";
import { dashboardProxy } from "@/server/dashboard-proxy";
export const dynamic = "force-dynamic";
export const GET = (request: NextRequest) => dashboardProxy(request, "/v1/owner/commands");
