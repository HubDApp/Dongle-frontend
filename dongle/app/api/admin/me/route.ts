/**
 * GET /api/admin/me?address=G...
 *
 * Returns whether the given Stellar public key is in the admin allowlist.
 * The allowlist itself is never sent — only a boolean `isAdmin` flag.
 *
 * This endpoint exists so the client can check admin access without the
 * NEXT_PUBLIC_ADMIN_ALLOWLIST variable leaking the full allowlist into the
 * browser bundle.
 */

import { NextRequest, NextResponse } from "next/server";
import { isAdminAllowed } from "@/lib/admin-auth";

export async function GET(req: NextRequest): Promise<NextResponse> {
  const address = req.nextUrl.searchParams.get("address");

  if (!address || !/^G[A-Z2-7]{55}$/.test(address)) {
    return NextResponse.json({ isAdmin: false }, { status: 200 });
  }

  return NextResponse.json({ isAdmin: isAdminAllowed(address) }, { status: 200 });
}
