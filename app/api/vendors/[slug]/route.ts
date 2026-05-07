import { NextResponse } from "next/server";
import { getVendorBySlug } from "@/lib/db/queries/vendors";
import { listProductsByVendor } from "@/lib/db/queries/products";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const v = await getVendorBySlug(slug);
  if (!v) return NextResponse.json({ error: "not found" }, { status: 404 });
  const products = await listProductsByVendor(v.id);
  return NextResponse.json({ vendor: v, products });
}
