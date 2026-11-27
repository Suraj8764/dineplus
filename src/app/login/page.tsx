"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed");
      } else {
        router.push(data.redirectTo || "/admin");
        router.refresh();
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4"
      style={{ background: "var(--stitch-surface)" }}
    >
      <div
        className="w-full max-w-sm rounded-3xl border p-8 shadow-sm"
        style={{
          borderColor: "var(--stitch-outline-variant)",
          background: "var(--stitch-surface-container-low)",
        }}
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-primary flex items-center justify-center shadow-md">
            <span className="material-symbols-outlined text-on-primary text-[24px]">restaurant</span>
          </div>
          <p
            className="text-xs font-semibold tracking-widest uppercase mb-1"
            style={{ color: "var(--stitch-primary)" }}
          >
            DinePlus SaaS Platform
          </p>
          <h1
            className="text-2xl font-bold"
            style={{ fontFamily: "var(--font-heading)", color: "var(--stitch-on-surface)" }}
          >
            Sign In
          </h1>
          <p className="text-xs mt-1" style={{ color: "var(--stitch-on-surface-variant)" }}>
            Super Admin &amp; Restaurant Staff Portal
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              className="block text-xs font-semibold mb-1.5 uppercase tracking-wider"
              style={{ color: "var(--stitch-on-surface-variant)" }}
            >
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="name@restaurant.com"
              className="w-full px-4 py-3 rounded-xl border text-sm outline-none transition-all"
              style={{
                background: "var(--stitch-surface-container)",
                borderColor: "var(--stitch-outline-variant)",
                color: "var(--stitch-on-surface)",
              }}
            />
          </div>

          <div>
            <label
              className="block text-xs font-semibold mb-1.5 uppercase tracking-wider"
              style={{ color: "var(--stitch-on-surface-variant)" }}
            >
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-xl border text-sm outline-none"
              style={{
                background: "var(--stitch-surface-container)",
                borderColor: "var(--stitch-outline-variant)",
                color: "var(--stitch-on-surface)",
              }}
            />
          </div>

          {error && (
            <p
              className="text-sm px-3 py-2 rounded-lg"
              style={{
                color: "var(--stitch-error)",
                background: "var(--stitch-error-container)",
              }}
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl text-sm font-semibold transition-opacity disabled:opacity-60 cursor-pointer shadow-sm"
            style={{
              background: "var(--stitch-primary)",
              color: "var(--stitch-on-primary)",
            }}
          >
            {loading ? "Authenticating…" : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
