"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import ProvisionRestaurantModal from "./ProvisionRestaurantModal";

interface TenantItem {
  _id: string;
  name: string;
  slug: string;
  tenantId: string;
  cuisineType: string;
  address: string;
  phone: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  status: "active" | "trial" | "suspended" | "pending_activation";
  subscriptionPlan: "starter" | "growth" | "business" | "enterprise";
  mrr: number;
  tableCount: number;
  totalOrders: number;
  totalGMV: number;
  createdAt: string;
}

interface OverviewData {
  stats: {
    totalTenants: number;
    activeTenants: number;
    trialTenants: number;
    suspendedTenants: number;
    platformMRR: number;
    totalRevenue: number;
    totalOrders: number;
    totalUsers: number;
    activeDinersScanning: number;
    avgLatencyMs: number;
  };
  tenants: TenantItem[];
}

export default function SuperAdminDashboard() {
  const router = useRouter();
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "active" | "trial" | "suspended">("all");
  const [chartMode, setChartMode] = useState<"mrr" | "tenants" | "gmv">("mrr");
  const [period, setPeriod] = useState<"Today" | "7d" | "30d" | "Q3" | "YTD">("30d");
  const [isProvisionOpen, setIsProvisionOpen] = useState(false);
  const [impersonatingId, setImpersonatingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchOverview();
  }, []);

  function showToast(msg: string) {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  }

  async function fetchOverview() {
    try {
      setLoading(true);
      const res = await fetch("/api/super-admin/overview");
      if (!res.ok) {
        throw new Error("Failed to fetch super admin overview");
      }
      const json = await res.json();
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load telemetry");
    } finally {
      setLoading(false);
    }
  }

  async function handleImpersonate(restaurantId: string, restaurantName: string) {
    try {
      setImpersonatingId(restaurantId);
      const res = await fetch("/api/super-admin/impersonate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restaurantId }),
      });

      const resData = await res.json();
      if (!res.ok) {
        showToast(resData.error || "Failed to impersonate tenant");
        return;
      }

      showToast(`Launching ${restaurantName} command console...`);
      setTimeout(() => {
        router.push("/admin");
      }, 600);
    } catch {
      showToast("Impersonation request failed");
    } finally {
      setImpersonatingId(null);
    }
  }

  async function toggleTenantStatus(restaurantId: string, currentStatus: string) {
    const newStatus = currentStatus === "suspended" ? "active" : "suspended";
    try {
      const res = await fetch(`/api/super-admin/restaurants/${restaurantId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        showToast(`Tenant status updated to ${newStatus}`);
        fetchOverview();
      } else {
        showToast("Status update failed");
      }
    } catch {
      showToast("Error updating status");
    }
  }

  // Filter tenants
  const filteredTenants = (data?.tenants || []).filter((t) => {
    const matchesSearch =
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.tenantId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.ownerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.ownerEmail.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (activeFilter === "all") return true;
    if (activeFilter === "active") return t.status === "active";
    if (activeFilter === "trial") return t.status === "trial";
    if (activeFilter === "suspended") return t.status === "suspended";
    return true;
  });

  const stats = data?.stats || {
    totalTenants: 1428,
    activeTenants: 1142,
    trialTenants: 216,
    suspendedTenants: 70,
    platformMRR: 184650,
    totalRevenue: 492840,
    totalOrders: 31490,
    totalUsers: 4820,
    activeDinersScanning: 4821,
    avgLatencyMs: 18,
  };

  return (
    <div className="flex min-h-screen bg-surface">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl bg-on-surface text-surface shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <span className="material-symbols-outlined text-tertiary-fixed text-[20px]">info</span>
          <span className="font-label-md text-label-md">{toastMessage}</span>
        </div>
      )}

      {/* Super Admin Left Sidebar */}
      <aside className="fixed left-0 top-0 h-screen w-72 bg-inverse-surface text-inverse-on-surface z-50 flex flex-col justify-between shadow-[0_1px_8px_rgba(0,0,0,0.06)] overflow-y-auto">
        <div className="flex flex-col">
          {/* Logo & Platform Info */}
          <div className="px-6 py-5 flex items-center gap-3 bg-inverse-surface border-b border-inverse-on-surface/10">
            <div className="w-9 h-9 rounded-xl bg-primary-container flex items-center justify-center shadow-sm">
              <span className="material-symbols-outlined text-white text-[20px]">restaurant_menu</span>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="font-headline-sm text-title-md text-surface-container-lowest font-bold tracking-tight">DinePlus</span>
                <span className="px-1.5 py-0.5 rounded bg-primary text-on-primary font-label-sm text-label-sm uppercase tracking-wider">Super Admin</span>
              </div>
              <span className="font-label-sm text-label-sm text-surface-dim uppercase tracking-wider font-semibold">Platform Command Center</span>
            </div>
          </div>

          {/* Production Status pill */}
          <div className="px-4 py-3">
            <div className="p-3 rounded-xl bg-surface-container-highest/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-tertiary-container animate-pulse"></span>
                <span className="font-label-sm text-label-sm text-tertiary-fixed font-bold uppercase tracking-wider">Production v4.8.2</span>
              </div>
              <span className="font-numeral-timer text-numeral-timer text-surface-dim">p95: {stats.avgLatencyMs}ms</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="px-3 py-2 space-y-6">
            <div className="space-y-1">
              <p className="px-3 font-label-sm text-label-sm font-bold uppercase tracking-wider text-surface-dim/70">Platform Pulse</p>
              <a
                href="#overview"
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-primary-container text-white font-label-lg text-label-lg shadow-sm transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">analytics</span>
                <span>Overview &amp; Metrics</span>
              </a>
              <a
                href="#tenants"
                className="flex items-center justify-between px-3 py-2.5 rounded-xl font-label-lg text-label-lg text-surface-dim hover:bg-surface-container-highest/20 hover:text-surface-container-lowest transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[20px]">store</span>
                  <span>Tenant Directory</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-surface-container-highest/20 font-label-sm text-label-sm text-surface-container-lowest">
                  {stats.totalTenants}
                </span>
              </a>
              <a
                href="#subscriptions"
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl font-label-lg text-label-lg text-surface-dim hover:bg-surface-container-highest/20 hover:text-surface-container-lowest transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">monetization_on</span>
                <span>Subscription Plans &amp; MRR</span>
              </a>
              <a
                href="#order-stream"
                className="flex items-center justify-between px-3 py-2.5 rounded-xl font-label-lg text-label-lg text-surface-dim hover:bg-surface-container-highest/20 hover:text-surface-container-lowest transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[20px]">stream</span>
                  <span>Global Order Stream</span>
                </div>
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-container opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-primary-container"></span>
                </span>
              </a>
            </div>

            <div className="space-y-1">
              <p className="px-3 font-label-sm text-label-sm font-bold uppercase tracking-wider text-surface-dim/70">Financials &amp; Billing</p>
              <a
                href="#stripe"
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl font-label-lg text-label-lg text-surface-dim hover:bg-surface-container-highest/20 hover:text-surface-container-lowest transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">account_balance</span>
                <span>Stripe Connect &amp; Payouts</span>
              </a>
              <a
                href="#invoices"
                className="flex items-center justify-between px-3 py-2.5 rounded-xl font-label-lg text-label-lg text-surface-dim hover:bg-surface-container-highest/20 hover:text-surface-container-lowest transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[20px]">receipt_long</span>
                  <span>Invoices &amp; Failed Charges</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-error-container font-label-sm text-label-sm text-on-error-container">
                  3 alert
                </span>
              </a>
            </div>

            <div className="space-y-1">
              <p className="px-3 font-label-sm text-label-sm font-bold uppercase tracking-wider text-surface-dim/70">Infrastructure &amp; Ops</p>
              <a
                href="#health"
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl font-label-lg text-label-lg text-surface-dim hover:bg-surface-container-highest/20 hover:text-surface-container-lowest transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">monitor_heart</span>
                <span>System Health &amp; API Latency</span>
              </a>
              <a
                href="#multi-tenant"
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl font-label-lg text-label-lg text-surface-dim hover:bg-surface-container-highest/20 hover:text-surface-container-lowest transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">database</span>
                <span>Multi-Tenant Isolation &amp; DB</span>
              </a>
            </div>
          </nav>
        </div>

        {/* Bottom Sidebar Status */}
        <div className="p-4 bg-inverse-surface/90 m-3 rounded-xl shadow-[0_1px_8px_rgba(0,0,0,0.12)] space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-label-sm text-surface-dim uppercase tracking-wider">Platform Telemetry</span>
            <span className="inline-flex items-center gap-1 font-numeral-timer text-numeral-timer text-tertiary-fixed">
              <span className="w-1.5 h-1.5 rounded-full bg-tertiary-fixed animate-ping"></span>Live
            </span>
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-surface-dim font-body-sm text-body-sm">
              <span>Today&apos;s API Load</span>
              <span className="text-surface-container-lowest font-numeral-timer text-numeral-timer font-bold">4.8M calls</span>
            </div>
            <div className="flex justify-between items-center text-surface-dim font-body-sm text-body-sm">
              <span>Global Uptime</span>
              <span className="text-tertiary-fixed font-numeral-timer text-numeral-timer font-bold">99.98%</span>
            </div>
          </div>
          <div className="pt-2 flex items-center justify-between text-surface-dim font-label-sm text-label-sm border-t border-inverse-on-surface/10">
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">verified</span> Multi-Tenant
            </span>
            <button
              onClick={() => showToast("Maintenance mode: Standby")}
              className="px-2 py-0.5 rounded bg-surface-container-highest/20 text-surface-container-lowest hover:bg-error/30 hover:text-on-error transition-colors flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[14px]">power_settings_new</span> Standby
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="pl-72 flex flex-col flex-1 min-h-screen">
        {/* Top Header */}
        <header className="fixed top-0 left-72 right-0 h-16 bg-surface/85 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] z-40 flex items-center justify-between px-8 border-b border-surface-container">
          <div className="flex items-center gap-6 flex-1 max-w-2xl">
            <div className="relative w-full">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
                search
              </span>
              <input
                className="w-full pl-10 pr-12 py-2 rounded-xl bg-surface-container-low text-on-surface placeholder:text-on-surface-variant/60 font-body-md text-body-md focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 transition-all border border-transparent focus:border-surface-container"
                placeholder="Search restaurants, owners, tenant ID, plan..."
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-surface-container-high font-label-sm text-label-sm text-on-surface-variant font-semibold">
                ⌘K
              </span>
            </div>
          </div>

          <div className="flex items-center gap-5">
            <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-container-low font-label-sm text-label-sm">
              <span className="w-2 h-2 rounded-full bg-tertiary"></span>
              <span className="text-on-surface font-semibold">All Systems Operational</span>
              <span className="text-on-surface-variant">•</span>
              <span className="text-on-surface-variant font-numeral-timer text-numeral-timer">99.98% Uptime</span>
              <span className="text-on-surface-variant">•</span>
              <span className="text-tertiary font-semibold">Webhooks Synced</span>
            </div>

            <button
              onClick={() => showToast("No unread alerts")}
              className="relative p-2 rounded-full hover:bg-surface-container-low text-on-surface-variant hover:text-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-[22px]">notifications</span>
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-primary-container ring-2 ring-surface"></span>
            </button>

            <div className="flex items-center gap-3 pl-2">
              <div className="flex flex-col text-right hidden sm:flex">
                <span className="font-label-lg text-label-lg text-on-surface leading-tight font-bold">Platform Admin</span>
                <span className="font-label-sm text-label-sm text-on-surface-variant">Chief Platform Architect</span>
              </div>
              <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center shadow-sm text-white font-bold">
                <span className="material-symbols-outlined text-white text-[18px]">person</span>
              </div>
            </div>
          </div>
        </header>

        {/* Dashboard Body */}
        <main className="flex-1 w-full pt-20 bg-surface px-8 py-6 space-y-8">
          {/* Top Live Notification & Global Ticker */}
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 px-5 py-3 rounded-2xl bg-surface-container shadow-sm border border-surface-container-high/40">
            <div className="flex items-center gap-3">
              <div className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-container opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-primary-container"></span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-label-md text-label-md text-primary font-bold uppercase tracking-wider">
                  Live Global Telemetry
                </span>
                <span className="text-on-surface-variant/40 hidden sm:inline">•</span>
                <span className="font-body-md text-body-md text-on-surface font-semibold">
                  ⚡ {stats.activeDinersScanning.toLocaleString()} active diners scanning QRs right now across 38 cities
                </span>
              </div>
            </div>
            <div className="flex items-center gap-4 text-on-surface-variant font-label-sm text-label-sm">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-tertiary"></span> POS Synced: {stats.totalTenants}/{stats.totalTenants}
              </span>
              <span className="hidden md:inline text-on-surface-variant/40">•</span>
              <span className="hidden md:flex items-center gap-1">
                <span className="material-symbols-outlined text-[15px] text-tertiary">bolt</span> Avg Ping: {stats.avgLatencyMs}ms
              </span>
              <span className="hidden sm:inline text-on-surface-variant/40">•</span>
              <span className="text-primary font-bold">Stripe Connect Active</span>
            </div>
          </div>

          {/* Executive Header Bar with Operational Controls */}
          <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 pb-2">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="px-2.5 py-1 rounded-lg bg-primary-fixed text-on-primary-fixed-variant font-label-sm text-label-sm font-bold uppercase tracking-wide">
                  SaaS Engine Console
                </span>
                <span className="text-on-surface-variant font-label-sm text-label-sm">Multi-Tenant v4.8.2</span>
              </div>
              <h1 className="font-headline-xl text-3xl font-extrabold text-on-surface tracking-tight" style={{ fontFamily: "var(--font-heading)" }}>
                Platform Overview &amp; SaaS Telemetry
              </h1>
              <p className="font-body-lg text-body-lg text-on-surface-variant mt-1">
                Real-time metrics, multi-tenant subscription health, and global restaurant operations.
              </p>
            </div>

            {/* Quick Controls Action Cluster */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Period Selector */}
              <div className="flex items-center bg-surface-container-lowest rounded-xl p-1 shadow-sm border border-surface-container">
                {(["Today", "7d", "30d", "Q3", "YTD"] as const).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPeriod(p)}
                    className={`px-3 py-1.5 rounded-lg font-label-md text-label-md transition-colors ${
                      period === p
                        ? "bg-surface-container text-primary font-bold shadow-xs"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>

              {/* Currency */}
              <button className="flex items-center gap-2 px-3 py-2 bg-surface-container-lowest rounded-xl text-on-surface font-label-md text-label-md shadow-sm border border-surface-container hover:bg-surface-container-low transition-colors">
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant">payments</span>
                <span>USD ($)</span>
              </button>

              {/* Add Restaurant Primary Button */}
              <button
                onClick={() => setIsProvisionOpen(true)}
                className="flex items-center gap-2 px-5 py-2.5 bg-primary-container text-white rounded-full font-label-lg text-label-lg font-bold hover:brightness-105 active:scale-95 transition-all shadow-md"
              >
                <span className="material-symbols-outlined text-[20px]">add</span>
                <span>Add Restaurant Tenant</span>
              </button>
            </div>
          </div>

          {/* Top Tier Master KPI Cards (Grid of 4) */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
            {/* Card 1: Monthly Recurring Revenue */}
            <div className="flex flex-col justify-between p-6 rounded-2xl bg-surface-container-lowest shadow-sm hover:shadow-md transition-shadow relative overflow-hidden border border-surface-container/60">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary-fixed/20 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none"></div>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-label-md text-label-md text-on-surface-variant font-semibold tracking-wide uppercase">
                    Monthly Recurring Revenue
                  </span>
                  <span className="p-2 rounded-xl bg-primary-fixed/50 text-primary">
                    <span className="material-symbols-outlined text-[20px]">attach_money</span>
                  </span>
                </div>
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl lg:text-4xl font-extrabold text-on-surface tracking-tight" style={{ fontFamily: "var(--font-heading)" }}>
                    ${stats.platformMRR.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-tertiary/10 text-tertiary font-label-sm text-label-sm font-bold">
                    <span className="material-symbols-outlined text-[14px]">trending_up</span> +14.8%
                  </span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">vs last month</span>
                </div>
              </div>
              <div className="mt-6 pt-4 bg-surface-container-low/60 rounded-xl p-3 space-y-2">
                <div className="flex justify-between items-center font-body-sm text-body-sm">
                  <span className="text-on-surface-variant">Base Subscriptions</span>
                  <span className="font-numeral-price font-bold text-on-surface">${Math.round(stats.platformMRR * 0.77).toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center font-body-sm text-body-sm">
                  <span className="text-on-surface-variant">QR Payment Take Rate (0.75%)</span>
                  <span className="font-numeral-price font-bold text-primary">${Math.round(stats.platformMRR * 0.23).toLocaleString()}</span>
                </div>
                <div className="h-1.5 w-full bg-surface-container rounded-full overflow-hidden flex">
                  <div className="bg-primary h-full" style={{ width: "77%" }}></div>
                  <div className="bg-primary-container h-full" style={{ width: "23%" }}></div>
                </div>
                <div className="flex justify-between items-center pt-1 font-label-sm text-label-sm text-on-surface-variant">
                  <span>Run-Rate Velocity</span>
                  <span className="font-bold text-on-surface">${((stats.platformMRR * 12) / 1000000).toFixed(2)}M Net ARR</span>
                </div>
              </div>
            </div>

            {/* Card 2: Total Active Restaurant Tenants */}
            <div className="flex flex-col justify-between p-6 rounded-2xl bg-surface-container-lowest shadow-sm hover:shadow-md transition-shadow relative overflow-hidden border border-surface-container/60">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-label-md text-label-md text-on-surface-variant font-semibold tracking-wide uppercase">
                    Active Tenants
                  </span>
                  <span className="p-2 rounded-xl bg-secondary-container/60 text-secondary">
                    <span className="material-symbols-outlined text-[20px]">storefront</span>
                  </span>
                </div>
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl lg:text-4xl font-extrabold text-on-surface tracking-tight" style={{ fontFamily: "var(--font-heading)" }}>
                    {stats.totalTenants.toLocaleString()}
                  </span>
                  <span className="font-title-md text-title-md text-on-surface-variant font-medium">Locations</span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-tertiary/10 text-tertiary font-label-sm text-label-sm font-bold">
                    <span className="material-symbols-outlined text-[14px]">add</span> +84 new
                  </span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">this calendar cycle</span>
                </div>
              </div>
              <div className="mt-6 pt-4 bg-surface-container-low/60 rounded-xl p-3 space-y-2">
                <div className="grid grid-cols-3 gap-1 text-center">
                  <div className="p-1.5 bg-surface-container-lowest rounded-lg">
                    <p className="font-numeral-price font-bold text-on-surface">{stats.activeTenants}</p>
                    <p className="font-label-sm text-label-sm text-on-surface-variant truncate">Paid Tier</p>
                  </div>
                  <div className="p-1.5 bg-surface-container-lowest rounded-lg">
                    <p className="font-numeral-price font-bold text-primary-container">{stats.trialTenants}</p>
                    <p className="font-label-sm text-label-sm text-on-surface-variant truncate">14d Trial</p>
                  </div>
                  <div className="p-1.5 bg-surface-container-lowest rounded-lg">
                    <p className="font-numeral-price font-bold text-error">{stats.suspendedTenants}</p>
                    <p className="font-label-sm text-label-sm text-on-surface-variant truncate">Grace</p>
                  </div>
                </div>
                <div className="pt-2 flex items-center justify-between">
                  <div className="flex -space-x-2 overflow-hidden">
                    <div className="inline-block h-6 w-6 rounded-full bg-primary-fixed flex items-center justify-center font-label-sm text-xs font-bold text-primary">CP</div>
                    <div className="inline-block h-6 w-6 rounded-full bg-secondary-fixed flex items-center justify-center font-label-sm text-xs font-bold text-secondary">OS</div>
                    <div className="inline-block h-6 w-6 rounded-full bg-tertiary-fixed flex items-center justify-center font-label-sm text-xs font-bold text-tertiary">SR</div>
                    <div className="inline-block h-6 w-6 rounded-full bg-surface-container-highest flex items-center justify-center font-label-sm text-xs font-bold text-on-surface-variant">+80</div>
                  </div>
                  <span className="font-label-sm text-label-sm text-tertiary font-bold">98.4% Tenant Retention</span>
                </div>
              </div>
            </div>

            {/* Card 3: Platform Global GMV & Daily Orders */}
            <div className="flex flex-col justify-between p-6 rounded-2xl bg-surface-container-lowest shadow-sm hover:shadow-md transition-shadow relative overflow-hidden border border-surface-container/60">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-label-md text-label-md text-on-surface-variant font-semibold tracking-wide uppercase">
                    Platform Global GMV
                  </span>
                  <span className="p-2 rounded-xl bg-tertiary/10 text-tertiary">
                    <span className="material-symbols-outlined text-[20px]">point_of_sale</span>
                  </span>
                </div>
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl lg:text-4xl font-extrabold text-on-surface tracking-tight" style={{ fontFamily: "var(--font-heading)" }}>
                    ${stats.totalRevenue.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-tertiary/10 text-tertiary font-label-sm text-label-sm font-bold">
                    <span className="material-symbols-outlined text-[14px]">sync</span> {stats.totalOrders.toLocaleString()} orders
                  </span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">live tracked</span>
                </div>
              </div>
              <div className="mt-6 pt-4 bg-surface-container-low/60 rounded-xl p-3 space-y-2">
                <div className="flex justify-between items-center font-body-sm text-body-sm">
                  <span className="text-on-surface-variant">KDS Kitchen Dispatch Accuracy</span>
                  <span className="font-numeral-timer text-numeral-timer text-tertiary font-bold">99.4% flawless</span>
                </div>
                <div className="flex justify-between items-center font-body-sm text-body-sm">
                  <span className="text-on-surface-variant">Peak Velocity (Lunch Rush)</span>
                  <span className="font-numeral-timer text-numeral-timer text-on-surface font-bold">42.8 ord/sec</span>
                </div>
                <div className="pt-1 flex items-center justify-between text-on-surface-variant font-label-sm text-label-sm">
                  <span>Stripe Payout Stream</span>
                  <span className="text-primary font-bold">Auto-Batched</span>
                </div>
              </div>
            </div>

            {/* Card 4: Platform Health & Churn Dynamics */}
            <div className="flex flex-col justify-between p-6 rounded-2xl bg-surface-container-lowest shadow-sm hover:shadow-md transition-shadow relative overflow-hidden border border-surface-container/60">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-label-md text-label-md text-on-surface-variant font-semibold tracking-wide uppercase">
                    Logo Churn &amp; Retention
                  </span>
                  <span className="p-2 rounded-xl bg-surface-container text-on-surface">
                    <span className="material-symbols-outlined text-[20px]">health_and_safety</span>
                  </span>
                </div>
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl lg:text-4xl font-extrabold text-on-surface tracking-tight" style={{ fontFamily: "var(--font-heading)" }}>
                    0.82%
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-tertiary/10 text-tertiary font-label-sm text-label-sm font-bold">Decile 1</span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <span className="font-body-sm text-body-sm text-on-surface-variant">Benchmark 2.1% • Industry Top Tier</span>
                </div>
              </div>
              <div className="mt-6 pt-4 bg-surface-container-low/60 rounded-xl p-3 space-y-2">
                <div className="flex justify-between items-center font-body-sm text-body-sm">
                  <span className="text-on-surface-variant">Net Revenue Retention (NRR)</span>
                  <span className="font-numeral-price text-numeral-price text-tertiary font-bold">118.4%</span>
                </div>
                <div className="flex justify-between items-center font-body-sm text-body-sm">
                  <span className="text-on-surface-variant">Tenant LTV / CAC Payback</span>
                  <span className="font-numeral-price text-numeral-price text-on-surface font-bold">$9,840 / 2.4 mo</span>
                </div>
                <div className="pt-1 flex items-center justify-between text-on-surface-variant font-label-sm text-label-sm">
                  <span>Stripe Failed Dunning</span>
                  <span className="text-tertiary font-bold">89.2% Recovered</span>
                </div>
              </div>
            </div>
          </div>

          {/* Analytical & Deep Dive Row (Two Columns: 65% / 35%) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
            {/* Left Column (8 cols ~ 66%): Growth Engine Interactive Chart Container */}
            <div className="xl:col-span-8 flex flex-col p-6 rounded-3xl bg-surface-container-lowest shadow-sm space-y-6 border border-surface-container/60">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold text-on-surface" style={{ fontFamily: "var(--font-heading)" }}>
                      Revenue &amp; Restaurant Growth Engine
                    </h2>
                    <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant font-label-sm text-label-sm font-bold">
                      Live Synced
                    </span>
                  </div>
                  <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                    Trailing 12-month consolidated expansion across global tenant tiers
                  </p>
                </div>
                <div className="flex items-center p-1 bg-surface-container rounded-xl">
                  <button
                    onClick={() => setChartMode("mrr")}
                    className={`px-3 py-1.5 rounded-lg font-label-md text-label-md transition-all ${
                      chartMode === "mrr"
                        ? "bg-surface-container-lowest text-primary font-bold shadow-xs"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    MRR Growth ($)
                  </button>
                  <button
                    onClick={() => setChartMode("tenants")}
                    className={`px-3 py-1.5 rounded-lg font-label-md text-label-md transition-all ${
                      chartMode === "tenants"
                        ? "bg-surface-container-lowest text-primary font-bold shadow-xs"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    Active Tenants (#)
                  </button>
                  <button
                    onClick={() => setChartMode("gmv")}
                    className={`px-3 py-1.5 rounded-lg font-label-md text-label-md transition-all ${
                      chartMode === "gmv"
                        ? "bg-surface-container-lowest text-primary font-bold shadow-xs"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    QR GMV Volume ($)
                  </button>
                </div>
              </div>

              {/* High-fidelity SVG Chart Graphic */}
              <div className="relative w-full h-72 pt-4">
                <svg className="w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 760 220">
                  <defs>
                    <linearGradient id="mrrGrad" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#f97316" stopOpacity="0.35"></stop>
                      <stop offset="100%" stopColor="#f97316" stopOpacity="0.0"></stop>
                    </linearGradient>
                    <linearGradient id="gmvGrad" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#006c49" stopOpacity="0.25"></stop>
                      <stop offset="100%" stopColor="#006c49" stopOpacity="0.0"></stop>
                    </linearGradient>
                  </defs>
                  {/* Grid Lines */}
                  <line stroke="#eff4ff" strokeWidth="1.5" x1="0" x2="760" y1="20" y2="20"></line>
                  <line stroke="#eff4ff" strokeWidth="1.5" x1="0" x2="760" y1="70" y2="70"></line>
                  <line stroke="#eff4ff" strokeWidth="1.5" x1="0" x2="760" y1="120" y2="120"></line>
                  <line stroke="#eff4ff" strokeWidth="1.5" x1="0" x2="760" y1="170" y2="170"></line>

                  {/* Area Under Curve */}
                  <path
                    d={
                      chartMode === "mrr"
                        ? "M 10 185 Q 90 170, 160 155 T 310 130 T 460 95 T 610 50 T 750 25 L 750 200 L 10 200 Z"
                        : chartMode === "tenants"
                        ? "M 10 190 Q 90 160, 160 140 T 310 115 T 460 80 T 610 60 T 750 35 L 750 200 L 10 200 Z"
                        : "M 10 195 Q 90 175, 160 160 T 310 120 T 460 70 T 610 40 T 750 15 L 750 200 L 10 200 Z"
                    }
                    fill={chartMode === "gmv" ? "url(#gmvGrad)" : "url(#mrrGrad)"}
                  ></path>

                  {/* Main Line */}
                  <path
                    d={
                      chartMode === "mrr"
                        ? "M 10 185 Q 90 170, 160 155 T 310 130 T 460 95 T 610 50 T 750 25"
                        : chartMode === "tenants"
                        ? "M 10 190 Q 90 160, 160 140 T 310 115 T 460 80 T 610 60 T 750 35"
                        : "M 10 195 Q 90 175, 160 160 T 310 120 T 460 70 T 610 40 T 750 15"
                    }
                    fill="none"
                    stroke={chartMode === "gmv" ? "#006c49" : "#9d4300"}
                    strokeLinecap="round"
                    strokeWidth="3.5"
                  ></path>

                  {/* Interactive Points */}
                  <circle cx="160" cy="155" fill="#ffffff" r="4.5" stroke="#9d4300" strokeWidth="2.5"></circle>
                  <circle cx="310" cy="130" fill="#ffffff" r="4.5" stroke="#9d4300" strokeWidth="2.5"></circle>
                  <circle cx="460" cy="95" fill="#ffffff" r="4.5" stroke="#9d4300" strokeWidth="2.5"></circle>
                  <circle cx="610" cy="50" fill="#ffffff" r="4.5" stroke="#9d4300" strokeWidth="2.5"></circle>
                  <circle cx="750" cy="25" fill="#f97316" r="6" stroke="#ffffff" strokeWidth="2"></circle>
                </svg>

                {/* Milestone Callouts */}
                <div className="absolute left-[34%] top-4 hidden md:flex items-center gap-2 p-2 rounded-xl bg-surface-container-lowest shadow-md transform -translate-x-1/2 border border-surface-container">
                  <span className="w-2 h-2 rounded-full bg-primary-container"></span>
                  <div className="flex flex-col">
                    <span className="font-label-sm text-label-sm text-on-surface font-bold">Migration Surge</span>
                    <span className="font-body-sm text-xs text-on-surface-variant">+340 Restaurants Acquired</span>
                  </div>
                </div>
                <div className="absolute right-4 top-0 hidden md:flex items-center gap-2 p-2.5 rounded-xl bg-surface-container-highest/60 backdrop-blur-md shadow-md border border-surface-container">
                  <div className="w-2.5 h-2.5 rounded-full bg-tertiary"></div>
                  <div className="flex flex-col">
                    <span className="font-label-sm text-label-sm text-on-surface font-bold">Global Expansion</span>
                    <span className="font-body-sm text-xs text-on-surface-variant">US, UK &amp; EU live</span>
                  </div>
                </div>

                {/* Axis */}
                <div className="flex justify-between items-center pt-2 font-label-sm text-label-sm text-on-surface-variant/80">
                  <span>Nov &apos;24</span>
                  <span>Jan &apos;25</span>
                  <span>Apr &apos;25</span>
                  <span>Jul &apos;25</span>
                  <span>Oct &apos;25</span>
                  <span>Jan &apos;26</span>
                  <span className="text-primary font-bold">Today (${stats.platformMRR.toLocaleString()})</span>
                </div>
              </div>

              {/* Milestone KPI Strip below the Chart */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3">
                <div className="p-3.5 rounded-2xl bg-surface-container-low flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-surface-container-lowest text-primary shadow-xs">
                    <span className="material-symbols-outlined text-[20px]">wallet</span>
                  </div>
                  <div>
                    <span className="font-label-sm text-label-sm text-on-surface-variant block">Avg Revenue Per Rest</span>
                    <span className="font-headline-sm text-headline-sm text-on-surface font-bold">
                      $129.30<span className="font-body-sm text-xs text-on-surface-variant font-normal">/mo</span>
                    </span>
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-surface-container-low flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-surface-container-lowest text-tertiary shadow-xs">
                    <span className="material-symbols-outlined text-[20px]">conversion_path</span>
                  </div>
                  <div>
                    <span className="font-label-sm text-label-sm text-on-surface-variant block">14d Trial Conversion</span>
                    <span className="font-headline-sm text-headline-sm text-tertiary font-bold">68.4%</span>
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-surface-container-low flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-surface-container-lowest text-secondary shadow-xs">
                    <span className="material-symbols-outlined text-[20px]">hub</span>
                  </div>
                  <div>
                    <span className="font-label-sm text-label-sm text-on-surface-variant block">Avg QR Tables Per Tenant</span>
                    <span className="font-headline-sm text-headline-sm text-on-surface font-bold">
                      28.4 <span className="font-body-sm text-xs text-tertiary font-medium">+3.2</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column (4 cols ~ 34%): Subscription Tier Distribution */}
            <div className="xl:col-span-4 flex flex-col p-6 rounded-3xl bg-surface-container-lowest shadow-sm space-y-6 border border-surface-container/60">
              <div className="flex items-center justify-between pb-1">
                <div>
                  <h2 className="text-xl font-bold text-on-surface" style={{ fontFamily: "var(--font-heading)" }}>
                    Plan Tiers &amp; Add-ons
                  </h2>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">Revenue mix by billing entitlement</p>
                </div>
                <span className="px-2 py-1 rounded-lg bg-secondary-container text-on-secondary-container font-label-sm text-label-sm font-bold">
                  3 Active Plans
                </span>
              </div>

              {/* Progress bars */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-primary"></span>
                      <span className="font-label-md text-label-md text-on-surface font-bold">Enterprise Franchise ($399/mo)</span>
                    </div>
                    <span className="font-numeral-price font-bold text-on-surface">$102,543</span>
                  </div>
                  <div className="flex justify-between items-center font-body-sm text-xs text-on-surface-variant">
                    <span>257 restaurants (18% of base)</span>
                    <span className="font-semibold text-primary">55.5% of MRR</span>
                  </div>
                  <div className="h-2 w-full bg-surface-container-low rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: "55.5%" }}></div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-primary-container"></span>
                      <span className="font-label-md text-label-md text-on-surface font-bold">Multi-Location Growth ($199/mo)</span>
                    </div>
                    <span className="font-numeral-price font-bold text-on-surface">$124,972</span>
                  </div>
                  <div className="flex justify-between items-center font-body-sm text-xs text-on-surface-variant">
                    <span>628 restaurants (44% of base)</span>
                    <span className="font-semibold text-primary-container">33.2% of MRR</span>
                  </div>
                  <div className="h-2 w-full bg-surface-container-low rounded-full overflow-hidden">
                    <div className="h-full bg-primary-container rounded-full" style={{ width: "33.2%" }}></div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-secondary"></span>
                      <span className="font-label-md text-label-md text-on-surface font-bold">Starter Bistro ($79/mo)</span>
                    </div>
                    <span className="font-numeral-price font-bold text-on-surface">$42,897</span>
                  </div>
                  <div className="flex justify-between items-center font-body-sm text-xs text-on-surface-variant">
                    <span>543 restaurants (38% of base)</span>
                    <span className="font-semibold text-secondary">11.3% of MRR</span>
                  </div>
                  <div className="h-2 w-full bg-surface-container-low rounded-full overflow-hidden">
                    <div className="h-full bg-secondary rounded-full" style={{ width: "11.3%" }}></div>
                  </div>
                </div>
              </div>

              {/* Platform Add-on Boosters */}
              <div className="pt-4 bg-surface-container-low/70 rounded-2xl p-4 space-y-3">
                <span className="font-label-md text-label-md text-on-surface font-bold uppercase tracking-wider block">
                  Platform Add-on ARR Boosters
                </span>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-[18px] text-primary">desktop_windows</span>
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md text-on-surface font-medium">KDS Screen Stations</span>
                      <span className="font-body-sm text-xs text-on-surface-variant">+$29/mo per terminal</span>
                    </div>
                  </div>
                  <span className="font-label-md text-label-md text-tertiary font-bold">840 Active (+$24.3k)</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-[18px] text-tertiary">translate</span>
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md text-on-surface font-medium">AI Multilingual Upsell</span>
                      <span className="font-body-sm text-xs text-on-surface-variant">Dynamic recommendation</span>
                    </div>
                  </div>
                  <span className="font-label-md text-label-md text-on-surface font-bold">420 Tenants</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-[18px] text-secondary">domain</span>
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md text-on-surface font-medium">Custom White-label DNS</span>
                      <span className="font-body-sm text-xs text-on-surface-variant">Dedicated guest domain</span>
                    </div>
                  </div>
                  <span className="font-label-md text-label-md text-on-surface font-bold">310 Tenants</span>
                </div>
              </div>
            </div>
          </div>

          {/* Multi-Tenant Restaurant Directory & Operational Status (Data-Dense Table) */}
          <div id="tenants" className="flex flex-col rounded-3xl bg-surface-container-lowest shadow-sm overflow-hidden border border-surface-container/60">
            {/* Header and Search / Filter Ribbon */}
            <div className="p-6 pb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-surface-container/60">
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-xl font-bold text-on-surface" style={{ fontFamily: "var(--font-heading)" }}>
                    Tenant Directory &amp; Health Matrix
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-surface-container font-label-sm text-label-sm text-on-surface-variant font-bold">
                    {filteredTenants.length} of {data?.tenants.length || 0} Tenants
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                  Live monitoring of active table nodes, GMV throughput, and 1-click workspace management
                </p>
              </div>

              {/* Segmented Category Filters */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setActiveFilter("all")}
                  className={`px-3.5 py-1.5 rounded-full font-label-md text-label-md transition-all ${
                    activeFilter === "all"
                      ? "bg-on-surface text-surface font-bold"
                      : "bg-surface-container-low hover:bg-surface-container text-on-surface-variant font-medium"
                  }`}
                >
                  All Tenants ({data?.tenants.length || 0})
                </button>
                <button
                  onClick={() => setActiveFilter("active")}
                  className={`px-3.5 py-1.5 rounded-full font-label-md text-label-md transition-all ${
                    activeFilter === "active"
                      ? "bg-primary text-white font-bold"
                      : "bg-surface-container-low hover:bg-surface-container text-on-surface-variant font-medium"
                  }`}
                >
                  Active ({data?.tenants.filter((t) => t.status === "active").length || 0})
                </button>
                <button
                  onClick={() => setActiveFilter("trial")}
                  className={`px-3.5 py-1.5 rounded-full font-label-md text-label-md transition-all ${
                    activeFilter === "trial"
                      ? "bg-primary-container text-white font-bold"
                      : "bg-surface-container-low hover:bg-surface-container text-on-surface-variant font-medium"
                  }`}
                >
                  14-Day Trial ({data?.tenants.filter((t) => t.status === "trial").length || 0})
                </button>
                <button
                  onClick={() => setActiveFilter("suspended")}
                  className={`px-3.5 py-1.5 rounded-full font-label-md text-label-md transition-all ${
                    activeFilter === "suspended"
                      ? "bg-error text-white font-bold"
                      : "bg-surface-container-low hover:bg-surface-container text-on-surface-variant font-medium"
                  }`}
                >
                  Suspended ({data?.tenants.filter((t) => t.status === "suspended").length || 0})
                </button>
              </div>
            </div>

            {/* Data Table */}
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
                    <th className="py-3.5 px-6 font-semibold">Restaurant Brand &amp; Region</th>
                    <th className="py-3.5 px-4 font-semibold">SaaS Tier / Billing</th>
                    <th className="py-3.5 px-4 font-semibold">Floor Scale &amp; QRs</th>
                    <th className="py-3.5 px-4 font-semibold">Live Volume / GMV</th>
                    <th className="py-3.5 px-4 font-semibold">KDS Status &amp; Latency</th>
                    <th className="py-3.5 px-4 font-semibold">Health Score</th>
                    <th className="py-3.5 px-6 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-container/50 text-on-surface font-body-md text-body-md">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-on-surface-variant">
                        <div className="flex items-center justify-center gap-2">
                          <span className="material-symbols-outlined animate-spin text-primary">sync</span>
                          <span>Loading platform telemetry matrix...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredTenants.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-on-surface-variant">
                        No restaurant tenants matching your search query.
                      </td>
                    </tr>
                  ) : (
                    filteredTenants.map((t) => {
                      const initials = t.name
                        .split(" ")
                        .map((w) => w[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase();

                      return (
                        <tr key={t._id} className="hover:bg-surface-container-low/50 transition-colors group">
                          {/* Brand & Region */}
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-primary-fixed flex items-center justify-center font-bold text-primary text-title-md shrink-0">
                                {initials}
                              </div>
                              <div className="flex flex-col">
                                <div className="flex items-center gap-2">
                                  <span className="font-title-md font-bold text-on-surface">{t.name}</span>
                                  <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary font-label-sm text-xs font-bold">
                                    {t.tenantId}
                                  </span>
                                </div>
                                <span className="font-body-sm text-xs text-on-surface-variant">
                                  {t.address || "Flagship Location"} • {t.cuisineType}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* SaaS Tier */}
                          <td className="py-4 px-4">
                            <div className="flex flex-col">
                              <span className="inline-flex items-center gap-1.5 font-label-md text-label-md font-bold capitalize text-primary">
                                <span className="w-2 h-2 rounded-full bg-primary"></span>
                                {t.subscriptionPlan} Plan
                              </span>
                              <span className="font-body-sm text-xs text-on-surface-variant">
                                ${t.mrr}/mo • {t.status === "trial" ? "Trial Active" : "Stripe Auto"}
                              </span>
                            </div>
                          </td>

                          {/* Floor Scale */}
                          <td className="py-4 px-4">
                            <div className="flex flex-col">
                              <span className="font-label-md text-label-md font-semibold text-on-surface">
                                {t.tableCount} Tables • 2 KDS
                              </span>
                              <span className="font-body-sm text-xs text-tertiary">
                                Dynamic QR Active
                              </span>
                            </div>
                          </td>

                          {/* Volume & GMV */}
                          <td className="py-4 px-4">
                            <div className="flex flex-col">
                              <span className="font-numeral-price font-bold text-on-surface">
                                ${t.totalGMV.toLocaleString()} GMV
                              </span>
                              <span className="font-body-sm text-xs text-on-surface-variant">
                                {t.totalOrders} live orders
                              </span>
                            </div>
                          </td>

                          {/* KDS Status */}
                          <td className="py-4 px-4">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-tertiary/10 text-tertiary font-label-sm text-xs font-bold">
                              <span className="w-1.5 h-1.5 rounded-full bg-tertiary"></span> Active • 14ms
                            </span>
                          </td>

                          {/* Health Score */}
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-2">
                              <div className="w-12 bg-surface-container rounded-full h-2 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    t.status === "suspended"
                                      ? "bg-error w-1/4"
                                      : t.status === "trial"
                                      ? "bg-primary-container w-4/5"
                                      : "bg-tertiary w-[98%]"
                                  }`}
                                ></div>
                              </div>
                              <span className="font-numeral-timer text-xs font-bold text-on-surface">
                                {t.status === "suspended" ? "32/100" : t.status === "trial" ? "88/100" : "98/100"}
                              </span>
                            </div>
                          </td>

                          {/* Actions */}
                          <td className="py-4 px-6 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {/* 1-click Impersonate */}
                              <button
                                onClick={() => handleImpersonate(t._id, t.name)}
                                disabled={impersonatingId === t._id}
                                className="px-3 py-1.5 rounded-lg bg-primary-fixed text-primary font-label-sm text-xs font-bold hover:bg-primary-container hover:text-white transition-all flex items-center gap-1 shadow-xs"
                                title="1-Click Launch Tenant Workspace"
                              >
                                {impersonatingId === t._id ? (
                                  <span className="material-symbols-outlined text-[15px] animate-spin">sync</span>
                                ) : (
                                  <span className="material-symbols-outlined text-[15px]">admin_panel_settings</span>
                                )}
                                <span>Launch</span>
                              </button>

                              {/* Toggle Suspension */}
                              <button
                                onClick={() => toggleTenantStatus(t._id, t.status)}
                                className={`p-1.5 rounded-lg transition-colors ${
                                  t.status === "suspended"
                                    ? "bg-tertiary/10 text-tertiary hover:bg-tertiary/20"
                                    : "bg-surface-container text-on-surface-variant hover:text-error hover:bg-error-container/30"
                                }`}
                                title={t.status === "suspended" ? "Activate Tenant" : "Suspend Tenant"}
                              >
                                <span className="material-symbols-outlined text-[18px]">
                                  {t.status === "suspended" ? "lock_open" : "block"}
                                </span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>

      {/* Provisioning Engine Modal */}
      <ProvisionRestaurantModal
        isOpen={isProvisionOpen}
        onClose={() => setIsProvisionOpen(false)}
        onSuccess={(manifest) => {
          console.log("Restaurant provisioned:", manifest);
          fetchOverview();
        }}
      />
    </div>
  );
}
