"use client";

import { useState } from "react";
import { formatPaise } from "@/lib/money";

export interface PlanRow {
  id: string;
  key: string;
  name: string;
  pricePaise: number;
  isCustomPricing: boolean;
  isActive: boolean;
  limits: { tables: number | null; staff: number | null; aiScanPages: number | null; branches: number | null };
  restaurantCount: number;
}

type LimitKey = keyof PlanRow["limits"];

const LIMIT_LABELS: Record<LimitKey, string> = {
  tables: "Tables",
  staff: "Staff accounts",
  aiScanPages: "AI scan pages / month",
  branches: "Branches",
};

function PlanCard({ plan }: { plan: PlanRow }) {
  const [name, setName] = useState(plan.name);
  const [rupees, setRupees] = useState(String(plan.pricePaise / 100));
  const [isActive, setIsActive] = useState(plan.isActive);
  const [limits, setLimits] = useState<Record<LimitKey, string>>({
    tables: plan.limits.tables === null ? "" : String(plan.limits.tables),
    staff: plan.limits.staff === null ? "" : String(plan.limits.staff),
    aiScanPages: plan.limits.aiScanPages === null ? "" : String(plan.limits.aiScanPages),
    branches: plan.limits.branches === null ? "" : String(plan.limits.branches),
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    const price = Math.round(Number(rupees) * 100);
    if (!Number.isFinite(price) || price < 0) {
      setMessage({ ok: false, text: "Enter a valid price." });
      setSaving(false);
      return;
    }
    const parsedLimits = Object.fromEntries(
      (Object.keys(limits) as LimitKey[]).map((k) => [k, limits[k].trim() === "" ? null : Number(limits[k])])
    );
    try {
      const res = await fetch(`/api/super-admin/plans/${plan.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, pricePaise: price, isActive, limits: parsedLimits }),
      });
      const json = await res.json();
      setMessage(res.ok ? { ok: true, text: "Saved." } : { ok: false, text: json.details?.[0]?.message ?? json.error ?? "Could not save." });
    } catch {
      setMessage({ ok: false, text: "Network error. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  const input = "mt-1 w-full px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container focus:outline-none focus:border-primary";

  return (
    <form onSubmit={save} className="rounded-lg bg-surface-container-lowest border border-surface-container shadow-card p-6 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-label-sm uppercase text-on-surface-variant">{plan.key}</p>
          <p className="text-numeral-price text-[24px] leading-8">
            {plan.isCustomPricing && plan.pricePaise === 0 ? "Custom" : formatPaise(plan.pricePaise)}
            <span className="text-body-sm text-on-surface-variant font-normal"> / month</span>
          </p>
          <p className="text-body-sm text-on-surface-variant">{plan.restaurantCount} restaurant{plan.restaurantCount === 1 ? "" : "s"}</p>
        </div>
        <label className="flex items-center gap-2 text-label-md">
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="accent-primary" />
          Available
        </label>
      </div>

      <label className="block text-label-md uppercase text-on-surface-variant">
        Name
        <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={60} className={input} />
      </label>
      <label className="block text-label-md uppercase text-on-surface-variant">
        Price per month (₹)
        <input value={rupees} onChange={(e) => setRupees(e.target.value)} type="number" min={0} step="0.01" required className={input} />
      </label>

      <fieldset className="grid grid-cols-2 gap-3">
        <legend className="text-label-md uppercase text-on-surface-variant mb-1">Limits (blank = unlimited)</legend>
        {(Object.keys(LIMIT_LABELS) as LimitKey[]).map((k) => (
          <label key={k} className="text-body-sm text-on-surface-variant">
            {LIMIT_LABELS[k]}
            <input
              type="number"
              min={0}
              value={limits[k]}
              placeholder="Unlimited"
              onChange={(e) => setLimits((l) => ({ ...l, [k]: e.target.value }))}
              className={input}
            />
          </label>
        ))}
      </fieldset>

      <div className="flex items-center justify-between">
        <p role="status" className={`text-body-sm ${message?.ok ? "text-tertiary" : "text-error"}`}>
          {message?.text}
        </p>
        <button type="submit" disabled={saving} className="px-5 py-2 rounded-full bg-primary-container text-on-primary-container text-label-lg font-bold hover:bg-primary hover:text-on-primary disabled:opacity-50">
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

export default function PlansManager({ plans }: { plans: PlanRow[] }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-headline-xl-mobile lg:text-headline-xl">Plans & pricing</h1>
        <p className="text-body-md text-on-surface-variant">
          Price changes apply to new assignments. Restaurants already subscribed keep the price they signed up with.
        </p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-4 gap-6">
        {plans.map((p) => (
          <PlanCard key={p.id} plan={p} />
        ))}
      </div>
    </div>
  );
}
