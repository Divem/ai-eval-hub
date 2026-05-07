import { db } from "@/lib/db/client";
import { vendors } from "@/lib/db/schema";

export async function VendorsGrid() {
  let all: { id: string; slug: string; nameZh: string }[] = [];
  try {
    all = await db.select().from(vendors);
  } catch {
    // DB 不可用时静默回退（静态构建场景）
  }
  return (
    <section className="container mx-auto py-16">
      <h2 className="text-3xl font-bold text-center mb-8">覆盖 16 家厂商</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-6">
        {all.map((v) => (
          <a
            key={v.id}
            href={`/vendors/${v.slug}`}
            className="border rounded p-4 text-center hover:shadow transition"
          >
            <div className="font-medium">{v.nameZh}</div>
          </a>
        ))}
      </div>
    </section>
  );
}
