import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { db } from "@/lib/db/client";
import { fxRates } from "@/lib/db/schema";

async function main() {
  await db.insert(fxRates).values({
    capturedAt: new Date().toISOString().slice(0, 10),
    rates: { USD: 1, CNY: 7.22, EUR: 0.92, GBP: 0.78, JPY: 155.4 },
  }).onConflictDoNothing();
  console.log("✅ Seeded fx rates");
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
