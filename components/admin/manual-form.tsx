"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ManualForm() {
  const [vendorSlug, setVendorSlug] = useState("");
  const [productSlug, setProductSlug] = useState("");
  const [planSlug, setPlanSlug] = useState("");
  const [billingModel, setBillingModel] = useState("per_token");
  const [pricingJson, setPricingJson] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [msg, setMsg] = useState("");

  async function submit() {
    setMsg("提交中…");
    const res = await fetch("/api/admin/manual", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        vendor_slug: vendorSlug, product_slug: productSlug, plan_slug: planSlug,
        billing_model: billingModel, pricing_jsonb: JSON.parse(pricingJson), currency,
      }),
    });
    const data = await res.json();
    setMsg(res.ok ? "✅ 写入成功" : `❌ ${data.error}`);
  }

  return (
    <div className="space-y-4 max-w-2xl">
      <div><Label>Vendor slug</Label><Input value={vendorSlug} onChange={(e) => setVendorSlug(e.target.value)} /></div>
      <div><Label>Product slug</Label><Input value={productSlug} onChange={(e) => setProductSlug(e.target.value)} /></div>
      <div><Label>Plan slug</Label><Input value={planSlug} onChange={(e) => setPlanSlug(e.target.value)} /></div>
      <div>
        <Label>Billing model</Label>
        <select value={billingModel} onChange={(e) => setBillingModel(e.target.value)} className="w-full border rounded p-2">
          <option value="per_token">per_token</option>
          <option value="per_seat_subscription">per_seat_subscription</option>
          <option value="coding_plan_quota">coding_plan_quota</option>
          <option value="hybrid">hybrid</option>
        </select>
      </div>
      <div>
        <Label>pricing_jsonb (JSON)</Label>
        <textarea value={pricingJson} onChange={(e) => setPricingJson(e.target.value)} className="w-full border rounded p-2 h-40 font-mono text-sm" />
      </div>
      <div><Label>Currency</Label><Input value={currency} onChange={(e) => setCurrency(e.target.value)} /></div>
      <Button onClick={submit}>提交</Button>
      {msg && <p>{msg}</p>}
    </div>
  );
}
