import Link from "next/link";
import { ArrowLeft, Database, FileClock, ReceiptText } from "lucide-react";
import { DensityShell } from "@/components/density-shell";
import { DensityToggle } from "@/components/density-toggle";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const links = [
    { href: "/admin", label: "方案定价管理", meta: "Pricing", icon: ReceiptText },
    { href: "/admin/staging", label: "价格审批", meta: "Staging", icon: FileClock },
    { href: "/admin/scrapes", label: "抓取日志", meta: "Scrapes", icon: Database },
  ];

  return (
    <DensityShell testId="admin-workspace" className="admin-workspace min-h-screen bg-background text-foreground md:flex">
      <aside className="admin-sidebar border-b bg-background md:sticky md:top-0 md:h-screen md:w-64 md:border-b-0 md:border-r">
        <div className="admin-sidebar-header border-b p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs font-semibold uppercase tracking-[0.24em] text-muted-foreground">
              Admin Panel
            </div>
            <DensityToggle iconOnly />
          </div>
          <h1 className="mt-4 text-xl font-bold">AI Eval Hub</h1>
        </div>
        <nav className="admin-nav space-y-2 p-4 text-sm">
          {links.map(({ href, label, meta, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="admin-nav-link flex items-center justify-between border px-4 py-3 hover:bg-muted"
            >
              <span className="flex min-w-0 items-center gap-3">
                <Icon className="h-4 w-4" />
                <span className="admin-nav-label whitespace-nowrap">{label}</span>
              </span>
              <span className="admin-nav-meta text-xs uppercase tracking-[0.18em] text-muted-foreground">{meta}</span>
            </Link>
          ))}
        </nav>
        <div className="mt-auto border-t p-4 md:absolute md:bottom-0 md:left-0 md:right-0">
          <Link href="/calculator" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" />
            返回评估站
          </Link>
        </div>
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
    </DensityShell>
  );
}
