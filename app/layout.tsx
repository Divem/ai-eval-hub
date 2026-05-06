import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Eval Hub",
  description: "评估 AI Coding 工具的团队成本",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
