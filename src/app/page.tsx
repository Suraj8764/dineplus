import Link from "next/link";

export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <main
      className="min-h-screen flex flex-col items-center justify-center"
      style={{ background: "var(--stitch-surface)", color: "var(--stitch-on-surface)" }}
    >
      <div className="max-w-2xl w-full px-6 py-16 text-center">
        <div
          className="inline-flex items-center gap-3 mb-8 px-5 py-2.5 rounded-full border"
          style={{
            borderColor: "var(--stitch-outline-variant)",
            background: "var(--stitch-surface-container-low)",
          }}
        >
          <span
            className="text-xs font-semibold tracking-widest uppercase"
            style={{ color: "var(--stitch-primary)", fontFamily: "var(--font-heading)" }}
          >
            DinePlus SaaS Platform
          </span>
        </div>

        <h1
          className="text-4xl sm:text-5xl font-bold mb-4 leading-tight"
          style={{ fontFamily: "var(--font-playfair)", color: "var(--stitch-on-surface)" }}
        >
          Smart QR Ordering &amp; Restaurant OS
        </h1>
        <p
          className="text-base sm:text-lg mb-10 max-w-xl mx-auto"
          style={{ color: "var(--stitch-on-surface-variant)" }}
        >
          Unified multi-tenant platform for contactless dining, live kitchen display, floor service dispatch, and central administrative control.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link
            href="/admin"
            className="flex flex-col items-start gap-2 p-5 rounded-2xl border transition-all hover:brightness-105"
            style={{
              borderColor: "var(--stitch-primary)",
              background: "var(--stitch-primary-container)",
            }}
          >
            <span className="text-2xl">🍽️</span>
            <span
              className="font-semibold text-base"
              style={{ color: "var(--stitch-on-primary-container)" }}
            >
              Restaurant Admin
            </span>
            <span className="text-sm text-left" style={{ color: "var(--stitch-on-primary-container)" }}>
              Live orders · Menu &amp; QR Studio · Floor
            </span>
          </Link>

          <Link
            href="/super-admin"
            className="flex flex-col items-start gap-2 p-5 rounded-2xl border transition-all hover:bg-surface-container-high/40"
            style={{
              borderColor: "var(--stitch-outline-variant)",
              background: "var(--stitch-surface-container)",
            }}
          >
            <span className="text-2xl">👑</span>
            <span className="font-semibold text-base" style={{ color: "var(--stitch-on-surface)" }}>
              Super Admin Center
            </span>
            <span className="text-sm text-left" style={{ color: "var(--stitch-on-surface-variant)" }}>
              Tenants · Plans · Support &amp; Metrics
            </span>
          </Link>

          <Link
            href="/kitchen"
            className="flex flex-col items-start gap-2 p-5 rounded-2xl border transition-all hover:bg-surface-container-high/40"
            style={{
              borderColor: "var(--stitch-outline-variant)",
              background: "var(--stitch-surface-container)",
            }}
          >
            <span className="text-2xl">👨‍🍳</span>
            <span className="font-semibold text-base" style={{ color: "var(--stitch-on-surface)" }}>
              Kitchen Display
            </span>
            <span className="text-sm text-left" style={{ color: "var(--stitch-on-surface-variant)" }}>
              Live prep tickets &amp; order stages
            </span>
          </Link>

          <Link
            href="/waiter"
            className="flex flex-col items-start gap-2 p-5 rounded-2xl border transition-all hover:bg-surface-container-high/40"
            style={{
              borderColor: "var(--stitch-outline-variant)",
              background: "var(--stitch-surface-container)",
            }}
          >
            <span className="text-2xl">🛎️</span>
            <span className="font-semibold text-base" style={{ color: "var(--stitch-on-surface)" }}>
              Waiter Dispatch
            </span>
            <span className="text-sm text-left" style={{ color: "var(--stitch-on-surface-variant)" }}>
              Ready orders · Guest service calls
            </span>
          </Link>
        </div>
      </div>
    </main>
  );
}
