"use client";

import { useState } from "react";
import {
  Rocket,
  X,
  CheckCircle2,
  Copy,
  ExternalLink,
  Store,
  User,
  CreditCard,
  Sparkles,
  Loader2,
} from "lucide-react";

interface ProvisionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (manifest: {
    restaurantId: string;
    name: string;
    slug: string;
    tenantId: string;
    ownerName: string;
    ownerEmail: string;
    subscriptionPlan: string;
    mrr: number;
    tableCount: number;
    activationToken: string;
    activationUrl: string;
    workspaceUrl: string;
    adminUrl: string;
    tempPassword: string;
  }) => void;
}

export default function ProvisionRestaurantModal({
  isOpen,
  onClose,
  onSuccess,
}: ProvisionModalProps) {
  const [name, setName] = useState("");
  const [cuisineType, setCuisineType] = useState("Contemporary Bistro & Grill");
  const [ownerName, setOwnerName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("+1 (555) 019-2834");
  const [address, setAddress] = useState("742 Evergreen Promenade");
  const [subscriptionPlan, setSubscriptionPlan] = useState("growth");
  const [tableCount, setTableCount] = useState(16);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    restaurantId: string;
    name: string;
    slug: string;
    tenantId: string;
    ownerName: string;
    ownerEmail: string;
    subscriptionPlan: string;
    mrr: number;
    tableCount: number;
    activationToken: string;
    activationUrl: string;
    workspaceUrl: string;
    adminUrl: string;
    tempPassword: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  async function handleProvision(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/super-admin/restaurants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          cuisineType,
          ownerName,
          ownerEmail,
          ownerPhone,
          address,
          subscriptionPlan,
          tableCount: Number(tableCount),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Provisioning failed.");
      } else {
        setResult(data.manifest);
        onSuccess(data.manifest);
      }
    } catch {
      setError("Network communication error.");
    } finally {
      setLoading(false);
    }
  }

  function copyActivation() {
    if (!result?.activationUrl) return;
    navigator.clipboard.writeText(result.activationUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl max-h-[92vh] flex flex-col bg-surface-container-lowest rounded-2xl shadow-2xl overflow-hidden border border-surface-container">
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-7 py-5 bg-surface-container-lowest border-b border-surface-container">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-primary-container text-white flex items-center justify-center shadow-sm">
              <Rocket className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl font-bold text-on-surface tracking-tight" style={{ fontFamily: "var(--font-heading)" }}>
                  Automated Restaurant Provisioning Engine
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-tertiary-container/15 text-tertiary text-xs font-bold uppercase tracking-wider flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-tertiary animate-pulse" />
                  Instant Pipeline
                </span>
              </div>
              <p className="text-xs text-secondary">
                Zero-downtime multi-tenant DB isolation, encrypted keys & owner invite orchestration
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-secondary hover:text-on-surface hover:bg-surface-container-low transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto px-7 py-6 space-y-6">
          {result ? (
            /* Success Manifest View */
            <div className="space-y-6 animate-in zoom-in-95 duration-200">
              <div className="p-6 rounded-2xl bg-tertiary-container/10 border border-tertiary/20 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-tertiary text-white flex items-center justify-center shrink-0 shadow-md">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-on-surface" style={{ fontFamily: "var(--font-heading)" }}>
                    Tenant Provisioned Successfully!
                  </h3>
                  <p className="text-xs text-secondary mt-0.5">
                    Workspace initialized with dedicated schema, {result.tableCount} table QR codes, and default menu categories.
                  </p>
                </div>
              </div>

              {/* Manifest Card */}
              <div className="p-5 rounded-xl bg-surface-container-low border border-surface-container space-y-3 text-sm">
                <div className="flex justify-between items-center py-1 border-b border-surface-container/60">
                  <span className="text-secondary text-xs font-semibold uppercase">Tenant Name</span>
                  <span className="font-bold text-on-surface">{result.name}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-surface-container/60">
                  <span className="text-secondary text-xs font-semibold uppercase">System Tenant ID</span>
                  <span className="font-mono font-bold text-primary">{result.tenantId}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-surface-container/60">
                  <span className="text-secondary text-xs font-semibold uppercase">Owner Account</span>
                  <span className="text-on-surface font-medium">{result.ownerName} ({result.ownerEmail})</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-surface-container/60">
                  <span className="text-secondary text-xs font-semibold uppercase">Temporary Password</span>
                  <span className="font-mono bg-surface-container px-2 py-0.5 rounded font-bold text-on-surface">
                    {result.tempPassword}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1">
                  <span className="text-secondary text-xs font-semibold uppercase">Plan & MRR</span>
                  <span className="capitalize font-bold text-tertiary">{result.subscriptionPlan} Tier (${result.mrr}/mo)</span>
                </div>
              </div>

              {/* Secure Activation Link */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-secondary">
                  Encrypted 48-Hour Owner Activation Link:
                </label>
                <div className="flex items-center gap-2 p-2 bg-surface-container rounded-xl border border-outline-variant/60">
                  <input
                    type="text"
                    readOnly
                    value={result.activationUrl}
                    className="flex-1 bg-transparent border-0 text-xs font-mono text-on-surface outline-none"
                  />
                  <button
                    onClick={copyActivation}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary-container transition-all"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copied ? "Copied!" : "Copy Link"}
                  </button>
                </div>
                <p className="text-[11px] text-secondary">
                  Send this link to the restaurant owner so they can set their password and start the guided onboarding wizard.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2">
                <a
                  href={result.activationUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 py-3 rounded-xl bg-primary text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm hover:bg-primary-container transition-all"
                >
                  <ExternalLink className="w-4 h-4" />
                  Open Owner Activation Wizard
                </a>
                <button
                  onClick={() => {
                    setResult(null);
                    onClose();
                  }}
                  className="px-6 py-3 rounded-xl bg-surface-container text-on-surface text-sm font-semibold hover:bg-surface-container-high transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            /* Provisioning Form */
            <form onSubmit={handleProvision} className="space-y-6">
              {error && (
                <div className="p-3.5 rounded-xl bg-error-container text-on-error-container text-xs font-semibold">
                  {error}
                </div>
              )}

              {/* Section 1: Restaurant Identity */}
              <div className="p-5 rounded-xl bg-surface-container-lowest border border-surface-container space-y-4">
                <div className="flex items-center gap-2 pb-1 border-b border-surface-container">
                  <Store className="w-4 h-4 text-primary" />
                  <h3 className="text-sm font-bold text-on-surface uppercase tracking-wide">
                    1. Restaurant Identity & Routing
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-secondary uppercase mb-1">
                      Restaurant Legal Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. The Copper Pan Bistro"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm text-on-surface focus:outline-none focus:bg-surface-container-lowest"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-secondary uppercase mb-1">
                      Cuisine & Category
                    </label>
                    <input
                      type="text"
                      value={cuisineType}
                      onChange={(e) => setCuisineType(e.target.value)}
                      placeholder="e.g. Modern Bistro, Woodfired Pizza"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm text-on-surface focus:outline-none focus:bg-surface-container-lowest"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-secondary uppercase mb-1">
                      Physical Address
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="e.g. 742 Evergreen Promenade, City Center"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm text-on-surface focus:outline-none focus:bg-surface-container-lowest"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Owner Information */}
              <div className="p-5 rounded-xl bg-surface-container-lowest border border-surface-container space-y-4">
                <div className="flex items-center gap-2 pb-1 border-b border-surface-container">
                  <User className="w-4 h-4 text-primary" />
                  <h3 className="text-sm font-bold text-on-surface uppercase tracking-wide">
                    2. Primary Restaurant Owner
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-secondary uppercase mb-1">
                      Owner Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      placeholder="e.g. Jennifer Miller"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm text-on-surface focus:outline-none focus:bg-surface-container-lowest"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-secondary uppercase mb-1">
                      Owner Email (Sign-in) *
                    </label>
                    <input
                      type="email"
                      required
                      value={ownerEmail}
                      onChange={(e) => setOwnerEmail(e.target.value)}
                      placeholder="owner@domain.com"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm text-on-surface focus:outline-none focus:bg-surface-container-lowest"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-secondary uppercase mb-1">
                      Direct Cell Phone
                    </label>
                    <input
                      type="text"
                      value={ownerPhone}
                      onChange={(e) => setOwnerPhone(e.target.value)}
                      placeholder="+1 (555) 000-0000"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm text-on-surface focus:outline-none focus:bg-surface-container-lowest"
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Subscription Tier & Tables */}
              <div className="p-5 rounded-xl bg-surface-container-lowest border border-surface-container space-y-4">
                <div className="flex items-center gap-2 pb-1 border-b border-surface-container">
                  <CreditCard className="w-4 h-4 text-primary" />
                  <h3 className="text-sm font-bold text-on-surface uppercase tracking-wide">
                    3. Subscription Tier & Table Entitlements
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { id: "starter", name: "Starter Plan", price: "$79 /mo", desc: "Up to 15 QR Tables • 1 KDS Station" },
                    { id: "growth", name: "Growth Plan", price: "$199 /mo", desc: "Up to 35 QR Tables • 3 KDS + Waiter App" },
                    { id: "enterprise", name: "Enterprise Plan", price: "$399 /mo", desc: "Up to 60 Tables • Unlimited KDS" },
                  ].map((tier) => (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setSubscriptionPlan(tier.id)}
                      className={`p-3.5 rounded-xl text-left border transition-all ${
                        subscriptionPlan === tier.id
                          ? "border-primary bg-primary-fixed/20 ring-1 ring-primary"
                          : "border-surface-container bg-surface-container-lowest hover:bg-surface-container-low"
                      }`}
                    >
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-bold text-xs text-on-surface">{tier.name}</span>
                        <span className="font-bold text-xs text-primary">{tier.price}</span>
                      </div>
                      <p className="text-[11px] text-secondary leading-tight">{tier.desc}</p>
                    </button>
                  ))}
                </div>

                <div className="pt-2">
                  <label className="block text-xs font-semibold text-secondary uppercase mb-1">
                    Initial Table Count (auto-generates table QR codes)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={tableCount}
                    onChange={(e) => setTableCount(Number(e.target.value))}
                    className="w-36 px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm text-on-surface"
                  />
                </div>
              </div>

              {/* Automated Pipeline Checklist */}
              <div className="p-4 rounded-xl bg-surface-container-low border border-surface-container space-y-2 text-xs">
                <span className="font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Automated Provisioning Pipeline Runlist:
                </span>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-secondary">
                  <li className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-tertiary" />
                    Dedicated multi-tenant DB schema & partition ID
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-tertiary" />
                    Mounts live workspace URL: /r/[slug]
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-tertiary" />
                    Pre-generates signed table QR code tokens
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-tertiary" />
                    Dispatches secure 48-hr owner activation invitation
                  </li>
                </ul>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold text-secondary hover:text-on-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 rounded-xl bg-primary text-white text-sm font-bold flex items-center gap-2 hover:bg-primary-container transition-all disabled:opacity-60 shadow-sm"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Provisioning Workspace…
                    </>
                  ) : (
                    <>
                      <Rocket className="w-4 h-4" />
                      Execute Provisioning Pipeline
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
