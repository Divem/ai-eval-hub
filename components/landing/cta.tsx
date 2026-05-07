import Link from "next/link";

export function CTA() {
  return (
    <section className="bg-primary/5 py-16 text-center">
      <h2 className="text-3xl font-bold mb-4">现在就估算你的团队成本</h2>
      <p className="text-muted-foreground mb-6">免费 · 无需注册 · 结果可分享</p>
      <Link
        href="/calculator"
        className="inline-block px-8 py-3 bg-primary text-primary-foreground rounded-lg font-semibold"
      >
        进入计算器 →
      </Link>
    </section>
  );
}
