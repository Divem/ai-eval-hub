"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ApproveButtons({ planId }: { planId: string }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const handle = async (action: "approve" | "reject") => {
    setBusy(true);
    const reason = action === "reject" ? prompt("拒绝原因？") ?? "" : "";
    await fetch(`/api/admin/${action}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ planId, reason }),
    });
    router.push("/admin/staging");
    router.refresh();
  };
  return (
    <div className="flex gap-2">
      <button
        disabled={busy}
        onClick={() => handle("approve")}
        className="px-4 py-2 bg-green-600 text-white rounded disabled:opacity-50"
      >
        批准
      </button>
      <button
        disabled={busy}
        onClick={() => handle("reject")}
        className="px-4 py-2 bg-red-600 text-white rounded disabled:opacity-50"
      >
        拒绝
      </button>
    </div>
  );
}
