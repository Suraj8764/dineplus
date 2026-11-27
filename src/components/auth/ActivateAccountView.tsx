"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

interface InviteInfo {
  user: { name: string; email: string };
  restaurant: { name: string; slug: string } | null;
}

type LoadState = { status: "loading" } | { status: "invalid"; message: string } | { status: "ready"; info: InviteInfo };

const STRENGTH_LABELS = ["Too short", "Weak", "Fair", "Good", "Strong"];

export default function ActivateAccountView({ token }: { token: string }) {
  const router = useRouter();
  const [load, setLoad] = useState<LoadState>({ status: "loading" });
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/auth/accept-invite?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await res.json();
        if (cancelled) return;
        setLoad(res.ok ? { status: "ready", info: data } : { status: "invalid", message: data.error ?? "Invalid invitation." });
      })
      .catch(() => !cancelled && setLoad({ status: "invalid", message: "Could not reach the server. Please try again." }));
    return () => {
      cancelled = true;
    };
  }, [token]);

  const checks = useMemo(
    () => ({
      length: password.length >= 10,
      letter: /[A-Za-z]/.test(password),
      number: /[0-9]/.test(password),
      symbol: /[^A-Za-z0-9]/.test(password),
    }),
    [password]
  );
  const valid = checks.length && checks.letter && checks.number;
  const strength = !password ? 0 : !valid ? 1 : password.length >= 14 && checks.symbol ? 4 : password.length >= 12 || checks.symbol ? 3 : 2;
  const matches = confirm.length > 0 && password === confirm;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return setError("Password must be at least 10 characters with a letter and a number.");
    if (!matches) return setError("Passwords do not match.");
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/auth/accept-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.details?.[0]?.message ?? data.error ?? "Activation failed.");
        setSubmitting(false);
        return;
      }
      setDone(true);
      router.push(data.redirectTo ?? "/admin");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface font-body-md flex flex-col">
      <header className="h-16 border-b border-surface-container bg-surface/80 backdrop-blur-xl flex items-center px-4 lg:px-8 gap-2">
        <span className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-on-primary">
          <span className="material-symbols-outlined text-[18px]">restaurant_menu</span>
        </span>
        <span className="text-title-md font-bold">DinePlus</span>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {load.status === "loading" && (
          <div className="lg:col-span-12 flex justify-center py-24 text-on-surface-variant gap-2 items-center">
            <span className="material-symbols-outlined animate-spin">progress_activity</span> Checking your invitation…
          </div>
        )}

        {load.status === "invalid" && (
          <div className="lg:col-span-8 lg:col-start-3 rounded-xl bg-surface-container-lowest border border-surface-container p-8 text-center shadow-card">
            <span className="material-symbols-outlined text-error text-[40px]">link_off</span>
            <h1 className="text-headline-lg mt-3">Invitation unavailable</h1>
            <p className="text-body-md text-on-surface-variant mt-2">{load.message}</p>
            <a href="/login" className="inline-block mt-6 px-6 py-3 rounded-full bg-primary-container text-on-primary-container text-label-lg">
              Go to sign in
            </a>
          </div>
        )}

        {load.status === "ready" && (
          <>
            <aside className="lg:col-span-5 rounded-xl bg-surface-container-lowest border border-surface-container p-6 shadow-card">
              <p className="text-label-sm uppercase text-primary">Your workspace</p>
              <h2 className="text-headline-lg mt-1">{load.info.restaurant?.name ?? "DinePlus"}</h2>
              <dl className="mt-6 space-y-3 text-body-md">
                <div className="flex justify-between gap-4">
                  <dt className="text-on-surface-variant">Owner</dt>
                  <dd className="font-semibold text-right">{load.info.user.name}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-on-surface-variant">Sign-in email</dt>
                  <dd className="font-semibold text-right break-all">{load.info.user.email}</dd>
                </div>
              </dl>
              <p className="text-body-sm text-on-surface-variant mt-6">
                Choose a password to activate your account. This link works once.
              </p>
            </aside>

            <section className="lg:col-span-7 rounded-xl bg-surface-container-lowest border border-surface-container p-6 lg:p-8 shadow-card">
              <h1 className="text-headline-xl-mobile lg:text-headline-xl">Activate your restaurant workspace</h1>

              {error && (
                <div role="alert" className="mt-4 p-3 rounded-lg bg-error-container text-on-error-container text-body-md flex gap-2">
                  <span className="material-symbols-outlined text-[18px]">error</span>
                  {error}
                </div>
              )}

              <form onSubmit={submit} className="mt-6 space-y-5">
                <div>
                  <div className="flex justify-between">
                    <label htmlFor="pw" className="text-label-md uppercase text-on-surface-variant">New password</label>
                    <span className="text-label-md text-on-surface-variant">{STRENGTH_LABELS[strength]}</span>
                  </div>
                  <div className="relative mt-1.5">
                    <input
                      id="pw"
                      type={show ? "text" : "password"}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="w-full px-4 py-3 pr-12 rounded-lg bg-surface-container-low border border-surface-container focus:outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      onClick={() => setShow((s) => !s)}
                      aria-label={show ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
                    >
                      <span className="material-symbols-outlined text-[20px]">{show ? "visibility_off" : "visibility"}</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 mt-2">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className={`h-1.5 rounded-full ${i <= strength ? (strength >= 3 ? "bg-tertiary-container" : "bg-primary-container") : "bg-surface-container"}`} />
                    ))}
                  </div>
                  <ul className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-body-sm">
                    {[
                      ["10+ characters", checks.length],
                      ["A letter", checks.letter],
                      ["A number", checks.number],
                    ].map(([label, ok]) => (
                      <li key={String(label)} className={ok ? "text-tertiary font-semibold" : "text-on-surface-variant"}>
                        {ok ? "✓" : "○"} {label}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <label htmlFor="pw2" className="text-label-md uppercase text-on-surface-variant">Confirm password</label>
                  <input
                    id="pw2"
                    type={show ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    required
                    className="mt-1.5 w-full px-4 py-3 rounded-lg bg-surface-container-low border border-surface-container focus:outline-none focus:border-primary"
                  />
                  {confirm && (
                    <p className={`text-body-sm mt-1 ${matches ? "text-tertiary" : "text-error"}`}>
                      {matches ? "Passwords match" : "Passwords do not match"}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting || done || !valid || !matches}
                  className="w-full py-3.5 rounded-full bg-primary-container text-on-primary-container text-label-lg font-bold shadow-sm hover:bg-primary hover:text-on-primary transition-colors disabled:opacity-50"
                >
                  {done ? "Activated, redirecting…" : submitting ? "Activating…" : "Activate and sign in"}
                </button>
              </form>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
