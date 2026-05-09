import "dotenv/config";
import { db } from "@/lib/db/client";
import { vendors, products } from "@/lib/db/schema";

async function main() {
  const v = await db.select({ slug: vendors.slug, id: vendors.id, nameZh: vendors.nameZh }).from(vendors).orderBy(vendors.slug);
  console.log("=== VENDORS ===");
  v.forEach((x) => console.log(x.slug, x.nameZh));

  const p = await db.select({ slug: products.slug, vendorId: products.vendorId, name: products.name }).from(products);
  console.log("\n=== PRODUCTS ===", p.length);
  p.forEach((x) => console.log(x.slug, x.name));
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
