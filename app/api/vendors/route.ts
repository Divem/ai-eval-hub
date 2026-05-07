import { NextResponse } from "next/server";
import { listActiveVendors } from "@/lib/db/queries/vendors";

export async function GET() {
  const rows = await listActiveVendors();
  return NextResponse.json({ vendors: rows });
}
