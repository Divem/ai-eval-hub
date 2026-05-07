import Link from "next/link";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex">
      <aside className="w-56 border-r p-4 space-y-2">
        <h2 className="font-bold mb-4">Admin</h2>
        <nav className="flex flex-col gap-2 text-sm">
          <Link href="/admin/staging">Staging</Link>
          <Link href="/admin/scrapes">Scrapes</Link>
          <Link href="/admin/manual">Manual entry</Link>
        </nav>
      </aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
