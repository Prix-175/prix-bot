import {commercialPathPaused} from "../../shared/src/access-mode.js";
/* Browser request ko authorize karke private backend API ko forward karta hai. */
import { readJsonBounded } from "./request-body";
import { NextRequest, NextResponse } from "next/server";
import { isOwnerRequest, sameOrigin } from "@/server/owner-auth";
import { getSession, canManageGuild } from "@/server/discord-auth";
import { prixApiRequest } from "@/server/prix-api";
import { connectionFailure } from "@/server/connection-errors";
export async function dashboardProxy(request: NextRequest, path: string, method: "GET" | "PUT" | "POST" = "GET", guildId?: string) {
  if(commercialPathPaused(path))return NextResponse.json({code:"COMMERCIAL_PAUSED",error:"Prix is currently free. Billing and tier changes are paused."},{status:409,headers:{"cache-control":"no-store"}});
  const requestId = crypto.randomUUID();
  try {
    const session = await getSession(request);
    if (method !== "GET" && !sameOrigin(request)) return NextResponse.json({
      error: "Cross-origin request rejected."
    }, {
      status: 403
    });
    if (guildId) {
      const local = !session && process.env.ENABLE_LOCAL_OWNER_ACCESS === "true" && guildId === process.env.TEST_GUILD_ID && (await isOwnerRequest(request));
      if (!local && (!session || !(await canManageGuild(session, guildId, {
        fresh: method !== "GET"
      })))) return NextResponse.json({
        error: session ? "You need Manage Server or an explicitly delegated dashboard role." : "Sign in with Discord to continue.",
        code: session ? "GUILD_ACCESS_DENIED" : "LOGIN_REQUIRED"
      }, {
        status: session ? 403 : 401,
        headers: {
          "cache-control": "no-store"
        }
      });
    } else if (!(await isOwnerRequest(request))) return NextResponse.json({
      error: "This page is private to the Prix owner."
    }, {
      status: session ? 403 : 401
    });
    let body: unknown;
    if (method !== "GET") {
      body = await readJsonBounded(request, path === "/v1/owner/catalog" ? 8 * 1024 * 1024 : guildId ? 2 * 1024 * 1024 : 16384);
    }
    // Local owner access is still authenticated by the signed owner cookie. Use
    // the configured owner ID for API audit/defence-in-depth checks instead of
    // a generic actor name.
    const actorId = session?.user.id ?? process.env.OWNER_USER_ID ?? "local-owner";
    const response = await prixApiRequest(path, {
      method,
      body,
      requestId,
      actorId
    });
    return NextResponse.json(response.data, {
      status: response.status,
      headers: {
        "cache-control": "no-store",
        "x-prix-request-id": requestId
      }
    });
  } catch (error) {
    const failure = connectionFailure(error, requestId);
    return NextResponse.json(failure.body, {
      status: failure.status,
      headers: failure.headers
    });
  }
}
