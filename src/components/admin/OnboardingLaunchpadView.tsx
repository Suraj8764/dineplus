"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";

interface OnboardingProps {
  tenant: {
    name: string;
    slug: string;
    tenantId: string;
    plan: string;
    mrr: number;
    ownerName: string;
    ownerRole: string;
    tableCount: number;
    onboardingStep?: number;
    onboardingCompleted?: boolean;
  };
}

export default function OnboardingLaunchpadView({ tenant }: OnboardingProps) {
  const [copied, setCopied] = useState(false);
  const [completedSteps, setCompletedSteps] = useState<number[]>(() => {
    const initial = [1];
    const maxStep = tenant.onboardingCompleted ? 4 : (tenant.onboardingStep ?? 1);
    for (let s = 2; s <= maxStep; s++) initial.push(s);
    return initial;
  });

  function copyUrl() {
    const url = `${tenant.slug}.dineplus.app`;
    navigator.clipboard.writeText(`https://${url}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const completionPct = (completedSteps.length / 4) * 100;
  // SVG circle calculation: radius = 15, circumference = 2 * PI * 15 ~= 94.2
  const dashoffset = 94.2 - (94.2 * completionPct) / 100;

  async function persistProgress(nextSteps: number[]) {
    const highest = Math.max(...nextSteps, 1);
    const completed = nextSteps.length === 4;
    try {
      await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          onboardingStep: highest,
          onboardingCompleted: completed,
        }),
      });
    } catch {}
  }

  function toggleStep(stepNum: number) {
    if (stepNum === 1) return; // Step 1 is always completed
    let updated: number[];
    if (completedSteps.includes(stepNum)) {
      updated = completedSteps.filter((s) => s !== stepNum);
    } else {
      updated = [...completedSteps, stepNum];
    }
    setCompletedSteps(updated);
    persistProgress(updated);
  }

  return (
    <div className="min-h-screen bg-surface font-body-md text-body-md text-on-surface antialiased">
      {/* Top Header */}
      <header className="fixed top-0 w-full z-50 bg-surface/80 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-surface-container/60">
        <div className="h-16 max-w-7xl mx-auto px-4 lg:px-8 flex items-center justify-between">
          <Link href="/admin" className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white">
              <span className="material-symbols-outlined text-[18px]">restaurant</span>
            </span>
            <span className="font-headline-sm text-xl font-bold text-on-surface" style={{ fontFamily: "var(--font-heading)" }}>
              DinePlus
            </span>
          </Link>

          <div className="flex items-center gap-4">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-label-sm text-xs font-bold">
              <span className="material-symbols-outlined text-[14px]">verified_user</span>
              Secure Tenant Activation
            </span>
            <Link
              href="/admin"
              className="font-label-lg text-xs font-bold text-on-surface-variant hover:text-primary transition-colors"
            >
              Skip to Admin
            </Link>
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white font-bold text-xs">
              {tenant.ownerName.slice(0, 2).toUpperCase()}
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="w-full pt-20 pb-16 max-w-7xl mx-auto px-4 lg:px-8">
        <div className="relative w-full py-6">
          <div className="relative max-w-5xl mx-auto flex flex-col gap-8">
            {/* Hero Launchpad Section */}
            <section className="relative bg-surface-container-lowest rounded-2xl shadow-xl overflow-hidden border border-surface-container">
              <div className="grid grid-cols-1 lg:grid-cols-12">
                <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
                  <div className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-label-sm text-xs font-bold">
                        <span className="w-2 h-2 rounded-full bg-tertiary animate-pulse"></span>
                        Workspace Active &amp; Isolated
                      </span>
                      <span className="font-label-sm text-xs text-on-surface-variant uppercase tracking-wider font-semibold">
                        Tenant ID • {tenant.tenantId}
                      </span>
                    </div>
                    <h1 className="text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight" style={{ fontFamily: "var(--font-heading)" }}>
                      Welcome to DinePlus, {tenant.name}!
                    </h1>
                    <p className="font-body-lg text-sm text-on-surface-variant">
                      Your dedicated hospitality environment is provisioned, encrypted, and ready for service configuration.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <div className="bg-surface-container-low rounded-xl p-3.5 flex items-center justify-between gap-2 min-w-0 border border-surface-container">
                      <div className="flex flex-col min-w-0">
                        <span className="font-label-sm text-[11px] text-on-surface-variant uppercase font-semibold">Live Workspace URL</span>
                        <a href={`/r/${tenant.slug}`} target="_blank" rel="noreferrer" className="font-label-lg text-xs text-primary truncate hover:underline font-bold">
                          {tenant.slug}.dineplus.app
                        </a>
                      </div>
                      <button
                        onClick={copyUrl}
                        className="shrink-0 w-8 h-8 rounded-full bg-surface-container-lowest text-on-surface-variant hover:text-primary shadow-sm flex items-center justify-center transition-transform active:scale-95 border border-surface-container"
                        title="Copy workspace URL"
                        type="button"
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          {copied ? "check" : "content_copy"}
                        </span>
                      </button>
                    </div>

                    <div className="bg-surface-container-low rounded-xl p-3.5 flex items-center gap-3 min-w-0 border border-surface-container">
                      <div className="w-8 h-8 rounded-full bg-primary-fixed text-primary flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[18px]">admin_panel_settings</span>
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-label-sm text-[11px] text-on-surface-variant uppercase font-semibold">Owner &amp; Role</span>
                        <span className="font-label-lg text-xs text-on-surface truncate font-bold">
                          {tenant.ownerName} ({tenant.ownerRole})
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-full bg-surface-container">
                  <Image
                    src="https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?auto=format&fit=crop&w=800&q=80"
                    alt="Bistro interior with tablet POS terminal"
                    fill
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-on-surface/80 via-on-surface/20 to-transparent flex flex-col justify-end p-6">
                    <div className="bg-surface-container-lowest/90 backdrop-blur-md rounded-xl p-3.5 shadow-md flex items-center justify-between gap-4 border border-surface-container">
                      <div className="flex flex-col">
                        <span className="font-label-sm text-[11px] text-tertiary uppercase font-bold">Environment Health</span>
                        <span className="font-title-md text-sm font-bold text-on-surface">99.99% Uptime SLA</span>
                      </div>
                      <span className="material-symbols-outlined text-tertiary text-[26px]">verified</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Quick-Start Setup Checklist */}
            <section className="flex flex-col gap-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <span className="font-label-sm text-xs text-primary uppercase tracking-wider font-bold">
                    Quick-Start Setup Checklist
                  </span>
                  <h2 className="text-2xl font-bold text-on-surface" style={{ fontFamily: "var(--font-heading)" }}>
                    Launch your floor &amp; kitchen in 4 steps
                  </h2>
                </div>

                <div className="flex items-center gap-3 bg-surface-container-lowest px-4 py-2 rounded-full shadow-sm border border-surface-container">
                  <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
                    <svg className="w-10 h-10 -rotate-90 text-surface-container-high" viewBox="0 0 36 36">
                      <circle cx="18" cy="18" fill="none" r="15" stroke="currentColor" strokeWidth="3.5"></circle>
                      <circle
                        className="text-tertiary transition-all duration-700"
                        cx="18"
                        cy="18"
                        fill="none"
                        r="15"
                        stroke="currentColor"
                        strokeDasharray="94.2"
                        strokeDashoffset={dashoffset}
                        strokeLinecap="round"
                        strokeWidth="3.5"
                      ></circle>
                    </svg>
                    <span className="absolute font-label-sm text-xs text-on-surface font-bold">{Math.round(completionPct)}%</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label-lg text-xs font-bold text-on-surface">
                      {completedSteps.length} of 4 complete
                    </span>
                    <span className="font-body-sm text-[11px] text-on-surface-variant">
                      {4 - completedSteps.length} steps remaining
                    </span>
                  </div>
                </div>
              </div>

              {/* Progress bar */}
              <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden">
                <div
                  className="h-full bg-tertiary rounded-full transition-all duration-700"
                  style={{ width: `${completionPct}%` }}
                ></div>
              </div>

              {/* 4 Interactive Step Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Step 01: Workspace & Tenant DB */}
                <div className="bg-surface-container-lowest rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4 border border-surface-container hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-tertiary-fixed text-tertiary flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[20px]">check_circle</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="font-label-sm text-[11px] text-tertiary uppercase font-bold">Step 01 • Completed</span>
                        <h3 className="font-title-md text-sm font-bold text-on-surface">Workspace &amp; Tenant DB Provisioned</h3>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-label-sm text-xs font-bold shrink-0">
                      Done
                    </span>
                  </div>
                  <p className="font-body-md text-xs text-on-surface-variant">
                    Isolated database schema, dynamic token signing, and admin credentials are live on{" "}
                    <span className="text-on-surface font-semibold">{tenant.slug}.dineplus.app</span>.
                  </p>
                </div>

                {/* Step 02: Digital Menu / AI Menu Scanner */}
                <div className="bg-surface-container-lowest rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4 border border-surface-container hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary-fixed text-primary flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[20px]">restaurant_menu</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="font-label-sm text-[11px] text-on-surface-variant uppercase font-semibold">
                          Step 02 • {completedSteps.includes(2) ? "Completed" : "Pending"}
                        </span>
                        <h3 className="font-title-md text-sm font-bold text-on-surface">Import or Scan Digital Menu</h3>
                      </div>
                    </div>
                    <button
                      onClick={() => toggleStep(2)}
                      className={`px-2.5 py-0.5 rounded-full font-label-sm text-xs font-bold shrink-0 cursor-pointer ${
                        completedSteps.includes(2)
                          ? "bg-tertiary-fixed text-on-tertiary-fixed"
                          : "bg-primary-fixed text-on-primary-fixed-variant"
                      }`}
                    >
                      {completedSteps.includes(2) ? "Done" : "Pending"}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <p className="font-body-md text-xs text-on-surface-variant">
                      Upload physical menu photos with AI Scanner or edit categories.
                    </p>
                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        href="/admin/menu"
                        className="inline-flex items-center gap-1 font-label-sm text-xs text-primary font-bold hover:underline"
                      >
                        AI Scanner
                        <span className="material-symbols-outlined text-[15px]">auto_awesome</span>
                      </Link>
                      <Link
                        href="/admin/menu"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary-container text-white font-label-sm text-xs font-bold hover:brightness-105"
                      >
                        Menu Builder
                        <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Step 03: Floor Plan & QRs */}
                <div className="bg-surface-container-lowest rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4 border border-surface-container hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[20px]">qr_code_2</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="font-label-sm text-[11px] text-on-surface-variant uppercase font-semibold">
                          Step 03 • {completedSteps.includes(3) ? "Completed" : "Pending"}
                        </span>
                        <h3 className="font-title-md text-sm font-bold text-on-surface">Configure Table Floor Plan &amp; QRs</h3>
                      </div>
                    </div>
                    <button
                      onClick={() => toggleStep(3)}
                      className={`px-2.5 py-0.5 rounded-full font-label-sm text-xs font-bold shrink-0 cursor-pointer ${
                        completedSteps.includes(3)
                          ? "bg-tertiary-fixed text-on-tertiary-fixed"
                          : "bg-surface-container text-on-surface-variant"
                      }`}
                    >
                      {completedSteps.includes(3) ? "Done" : "Pending"}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <p className="font-body-md text-xs text-on-surface-variant">
                      Map {tenant.tableCount} dining zones and generate table-side QR codes.
                    </p>
                    <Link
                      href="/admin/tables"
                      className="inline-flex items-center gap-1 font-label-lg text-xs text-primary font-bold hover:text-primary-container shrink-0 transition-colors"
                    >
                      Open Floor Plan
                      <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                    </Link>
                  </div>
                </div>

                {/* Step 04: Connect Stripe & Launch KDS */}
                <div className="bg-surface-container-lowest rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4 border border-surface-container hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[20px]">payments</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="font-label-sm text-[11px] text-on-surface-variant uppercase font-semibold">
                          Step 04 • {completedSteps.includes(4) ? "Completed" : "Pending"}
                        </span>
                        <h3 className="font-title-md text-sm font-bold text-on-surface">Connect Stripe &amp; Launch KDS</h3>
                      </div>
                    </div>
                    <button
                      onClick={() => toggleStep(4)}
                      className={`px-2.5 py-0.5 rounded-full font-label-sm text-xs font-bold shrink-0 cursor-pointer ${
                        completedSteps.includes(4)
                          ? "bg-tertiary-fixed text-on-tertiary-fixed"
                          : "bg-surface-container text-on-surface-variant"
                      }`}
                    >
                      {completedSteps.includes(4) ? "Done" : "Pending"}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <p className="font-body-md text-xs text-on-surface-variant">
                      Enable table card payments and open kitchen display stations.
                    </p>
                    <Link
                      href="/kitchen"
                      className="inline-flex items-center gap-1 font-label-lg text-xs text-primary font-bold hover:text-primary-container shrink-0 transition-colors"
                    >
                      Open KDS
                      <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                    </Link>
                  </div>
                </div>
              </div>
            </section>

            {/* Bottom Action Section */}
            <section className="bg-surface-container-lowest/90 backdrop-blur-md rounded-2xl p-6 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4 border border-surface-container">
              <div className="flex items-center gap-3 text-on-surface-variant">
                <span className="material-symbols-outlined text-primary text-[24px]">rocket_launch</span>
                <span className="font-body-md text-sm font-semibold text-on-surface">
                  Ready to manage {tenant.name}?
                </span>
              </div>
              <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
                <Link
                  href="/admin"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-primary-container hover:bg-primary text-white font-label-lg text-xs font-bold shadow-md transition-all active:scale-[0.98]"
                >
                  <span>Launch Operations Portal</span>
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </Link>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
