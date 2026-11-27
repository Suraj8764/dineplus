"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ProvisionRestaurantDialog, { type InviteResult, type PlanOption } from "./ProvisionRestaurantDialog";

interface Row {
  id: string;
  name: string;
  slug: string;
  tenantId: string;
  category: string;
  status: string;
  ownerName: string;
  ownerEmail: string;
  planName: string;
  planKey: string;
  subscriptionStatus: string;
  renewsAt?: string;
  tables: number;
  orders: number;
  createdAt: string;
}

interface ListResponse {
  items: Row[];
  total: number;
  page: number;
  pageSize: number;
}

const STATUS_STYLES: Record<string, string> = {
  active: "bg-status-ready/15 text-status-ready-text",
  trial: "bg-status-cooking/15 text-status-cooking-text",
  pending_activation: "bg-status-cooking/15 text-status-cooking-text",
  suspended: "bg-status-alert/15 text-status-alert-text",
  inactive: "bg-surface-container text-on-surface-variant",
};

const PAGE_SIZE = 15;

export default function RestaurantsManager({ plans, openNew }: { plans: PlanOption[]; openNew: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [showDialog, setShowDialog] = useState(openNew);
  const [invite, setInvite] = useState<InviteResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQ(q);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
    if (debouncedQ) params.set("q", debouncedQ);
    if (status) params.set("status", status);
    fetch(`/api/super-admin/restaurants?${params}`, { signal: controller.signal })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Could not load restaurants");
        setData(json);
        setError("");
      })
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setError(e instanceof Error ? e.message : "Could not load restaurants");
      })
      .finally(() => !controller.signal.aborted && setLoading(false));
    return () => controller.abort();
  }, [page, debouncedQ, status, reloadKey]);

  const reload = useCallback(() => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  }, []);

  async function call(id: string, url: string, init: RequestInit, success: string) {
    setBusyId(id);
    setNotice("");
    try {
      const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json" } });
      const json = await res.json();
      if (!res.ok) {
        setNotice(json.details?.[0]?.message ?? json.error ?? "Action failed");
        return null;
      }
      setNotice(success);
      return json;
    } catch {
      setNotice("Network error. Please try again.");
      return null;
    } finally {
      setBusyId(null);
    }
  }

  async function setRestaurantStatus(row: Row, next: "active" | "suspended") {
    if (next === "suspended" && !window.confirm(`Suspend ${row.name}? All of its users will be signed out and QR menus will stop working.`)) return;
    const ok = await call(row.id, `/api/super-admin/restaurants/${row.id}`, { method: "PATCH", body: JSON.stringify({ status: next }) }, `${row.name} is now ${next}.`);
    if (ok) reload();
  }

  async function changePlan(row: Row, planId: string) {
    const ok = await call(row.id, `/api/super-admin/restaurants/${row.id}`, { method: "PATCH", body: JSON.stringify({ planId }) }, `Plan updated for ${row.name}.`);
    if (ok) reload();
  }

  async function resetAdmin(row: Row) {
    if (!window.confirm(`Reset admin access for ${row.name}? The owner is signed out and must set a new password from a fresh invitation.`)) return;
    const json = await call(row.id, `/api/super-admin/restaurants/${row.id}/reset-admin`, { method: "POST" }, "Admin access reset.");
    if (json) {
      setInvite({ restaurantName: row.name, ownerEmail: row.ownerEmail, inviteUrl: json.inviteUrl, inviteExpiresAt: json.inviteExpiresAt, emailSent: json.emailSent });
      reload();
    }
  }

  async function openWorkspace(row: Row) {
    const json = await call(row.id, "/api/super-admin/impersonate", { method: "POST", body: JSON.stringify({ restaurantId: row.id }) }, `Opening ${row.name}…`);
    if (json) router.push(json.redirectTo ?? "/admin");
  }

  async function copyInvite() {
    if (!invite) return;
    await navigator.clipboard.writeText(invite.inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const activePlans = plans.filter((p) => p.isActive);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-headline-xl-mobile lg:text-headline-xl">Restaurants</h1>
          <p className="text-body-md text-on-surface-variant">{data ? `${data.total} total` : "Loading…"}</p>
        </div>
        <button
          onClick={() => setShowDialog(true)}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-primary-container text-on-primary-container text-label-lg font-bold hover:bg-primary hover:text-on-primary transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">add_business</span> Add restaurant
        </button>
      </div>

      {invite && (
        <div role="status" className="rounded-lg border border-tertiary-container bg-tertiary-fixed/40 p-5">
          <p className="text-label-lg font-bold">Invitation for {invite.restaurantName}</p>
          <p className="text-body-md text-on-surface-variant mt-1">
            {invite.emailSent
              ? `Emailed to ${invite.ownerEmail}. You can also share the link below.`
              : `Email is not configured, so share this link with ${invite.ownerEmail} yourself.`}{" "}
            It works once and expires {new Date(invite.inviteExpiresAt).toLocaleString("en-IN")}.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <input readOnly value={invite.inviteUrl} onFocus={(e) => e.target.select()} aria-label="Invitation link" className="flex-1 min-w-[240px] px-3 py-2 rounded-lg bg-surface-container-lowest border border-surface-container text-body-sm" />
            <button onClick={copyInvite} className="px-4 py-2 rounded-full bg-primary-container text-on-primary-container text-label-lg">
              {copied ? "Copied" : "Copy link"}
            </button>
            <button onClick={() => setInvite(null)} className="px-4 py-2 rounded-full border border-surface-container text-label-lg">
              Dismiss
            </button>
          </div>
        </div>
      )}

      {notice && (
        <p role="status" className="text-body-md px-4 py-2 rounded-lg bg-surface-container-low">
          {notice}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name, slug or owner"
          aria-label="Search restaurants"
          className="flex-1 min-w-[220px] px-4 py-2.5 rounded-full bg-surface-container-lowest border border-surface-container focus:outline-none focus:border-primary"
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by status"
          className="px-4 py-2.5 rounded-full bg-surface-container-lowest border border-surface-container"
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="trial">Trial</option>
          <option value="inactive">Inactive</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      <div className="rounded-lg bg-surface-container-lowest border border-surface-container shadow-card overflow-x-auto">
        {error ? (
          <div role="alert" className="p-8 text-center text-error">
            {error}{" "}
            <button onClick={reload} className="underline">
              Retry
            </button>
          </div>
        ) : loading && !data ? (
          <p className="p-10 text-center text-on-surface-variant">Loading restaurants…</p>
        ) : data && data.items.length === 0 ? (
          <p className="p-10 text-center text-on-surface-variant">{debouncedQ || status ? "No restaurants match your filters." : "No restaurants yet. Add your first one."}</p>
        ) : (
          <table className="w-full text-left text-body-md">
            <thead className="bg-surface-container-low text-label-md uppercase text-on-surface-variant">
              <tr>
                <th className="py-3 px-5">Restaurant</th>
                <th className="py-3 px-4">Owner</th>
                <th className="py-3 px-4">Plan</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Tables</th>
                <th className="py-3 px-4 text-right">Orders</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className={loading ? "opacity-60" : ""}>
              {data?.items.map((row) => (
                <tr key={row.id} className="border-t border-surface-container align-top">
                  <td className="py-3 px-5">
                    <p className="font-semibold">{row.name}</p>
                    <p className="text-body-sm text-on-surface-variant">/{row.slug} · {row.category}</p>
                  </td>
                  <td className="py-3 px-4">
                    <p>{row.ownerName}</p>
                    <p className="text-body-sm text-on-surface-variant">{row.ownerEmail}</p>
                  </td>
                  <td className="py-3 px-4">
                    <select
                      aria-label={`Plan for ${row.name}`}
                      value={activePlans.find((p) => p.key === row.planKey)?.id ?? ""}
                      disabled={busyId === row.id}
                      onChange={(e) => e.target.value && changePlan(row, e.target.value)}
                      className="px-2 py-1 rounded-lg bg-surface-container-low border border-surface-container text-body-sm"
                    >
                      {!activePlans.some((p) => p.key === row.planKey) && <option value="">{row.planName}</option>}
                      {activePlans.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    {row.renewsAt && <p className="text-body-sm text-on-surface-variant mt-1">Renews {new Date(row.renewsAt).toLocaleDateString("en-IN")}</p>}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-label-sm uppercase ${STATUS_STYLES[row.status] ?? STATUS_STYLES.inactive}`}>{row.status.replace("_", " ")}</span>
                  </td>
                  <td className="py-3 px-4 text-right text-numeral-timer">{row.tables}</td>
                  <td className="py-3 px-4 text-right text-numeral-timer">{row.orders}</td>
                  <td className="py-3 px-5">
                    <div className="flex flex-wrap justify-end gap-2">
                      <button disabled={busyId === row.id} onClick={() => openWorkspace(row)} className="px-3 py-1.5 rounded-full border border-surface-container text-label-md hover:bg-surface-container">
                        Open
                      </button>
                      <button disabled={busyId === row.id} onClick={() => resetAdmin(row)} className="px-3 py-1.5 rounded-full border border-surface-container text-label-md hover:bg-surface-container">
                        Reset admin
                      </button>
                      {row.status === "suspended" || row.status === "inactive" ? (
                        <button disabled={busyId === row.id} onClick={() => setRestaurantStatus(row, "active")} className="px-3 py-1.5 rounded-full bg-tertiary-container text-on-tertiary-container text-label-md">
                          Activate
                        </button>
                      ) : (
                        <button disabled={busyId === row.id} onClick={() => setRestaurantStatus(row, "suspended")} className="px-3 py-1.5 rounded-full bg-error-container text-on-error-container text-label-md">
                          Suspend
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {data && totalPages > 1 && (
        <div className="flex items-center justify-between">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="px-4 py-2 rounded-full border border-surface-container disabled:opacity-40">
            Previous
          </button>
          <span className="text-body-md text-on-surface-variant">
            Page {page} of {totalPages}
          </span>
          <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="px-4 py-2 rounded-full border border-surface-container disabled:opacity-40">
            Next
          </button>
        </div>
      )}

      {showDialog && (
        <ProvisionRestaurantDialog
          plans={plans}
          onClose={() => setShowDialog(false)}
          onCreated={(result) => {
            setShowDialog(false);
            setInvite(result);
            reload();
          }}
        />
      )}
    </div>
  );
}
