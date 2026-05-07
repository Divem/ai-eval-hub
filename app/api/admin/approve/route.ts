import { NextRequest, NextResponse } from "next/server";
import { approveStagingPlan } from "@/lib/admin/approve";

export async function POST(req: NextRequest) {
  const { planId } = await req.json();
  await approveStagingPlan(planId, req.headers.get("x-admin-user") ?? "admin");
  return NextResponse.json({ ok: true });
}
