import { NextRequest, NextResponse } from "next/server";
import { rejectStagingPlan } from "@/lib/admin/approve";

export async function POST(req: NextRequest) {
  const { planId, reason } = await req.json();
  await rejectStagingPlan(planId, req.headers.get("x-admin-user") ?? "admin", reason);
  return NextResponse.json({ ok: true });
}
