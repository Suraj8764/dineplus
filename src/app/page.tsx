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
            className="text-sm font-semibold tracking-widest uppercase"
            style={{ color: "var(--stitch-primary)", fontFamily: "var(--font-cinzel)" }}
          >
            Velouté Dining Systems
          </span>
        </div>

        <h1
          className="text-5xl font-bold mb-4 leading-tight"
          style={{ fontFamily: "var(--font-playfair)", color: "var(--stitch-on-surface)" }}
        >
          QR Ordering SaaS
        </h1>
        <p
          className="text-lg mb-10"
          style={{ color: "var(--stitch-on-surface-variant)" }}
        >
          Multi-tenant restaurant platform. Scan to order, live kitchen display,
          floor dispatch, and white-label brand studio.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-12">
          <Link
            href="/r/latelier-veloute/table/14?token=vl-t14-salon-c4e8a2f6b9"
            className="flex flex-col items-start gap-2 p-5 rounded-2xl border"
            style={{
              borderColor: "var(--stitch-outline-variant)",
              background: "var(--stitch-surface-container)",
            }}
          >
            <span className="text-2xl">📱</span>
            <span className="font-semibold text-base" style={{ color: "var(--stitch-on-surface)" }}>
              Customer Menu Demo
            </span>
            <span className="text-sm" style={{ color: "var(--stitch-on-surface-variant)" }}>
              L&apos;Atelier Velouté · Table 14
            </span>
          </Link>

          <Link
            href="/admin"
            className="flex flex-col items-start gap-2 p-5 rounded-2xl border"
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
              Admin Dashboard
            </span>
            <span className="text-sm" style={{ color: "var(--stitch-on-primary-container)" }}>
              Live orders · Kitchen · Settings
            </span>
          </Link>

          <Link
            href="/kitchen"
            className="flex flex-col items-start gap-2 p-5 rounded-2xl border"
            style={{
              borderColor: "var(--stitch-outline-variant)",
              background: "var(--stitch-surface-container)",
            }}
          >
            <span className="text-2xl">👨‍🍳</span>
            <span className="font-semibold text-base" style={{ color: "var(--stitch-on-surface)" }}>
              Kitchen Display
            </span>
            <span className="text-sm" style={{ color: "var(--stitch-on-surface-variant)" }}>
              Real-time ticket management
            </span>
          </Link>

          <Link
            href="/waiter"
            className="flex flex-col items-start gap-2 p-5 rounded-2xl border"
            style={{
              borderColor: "var(--stitch-outline-variant)",
              background: "var(--stitch-surface-container)",
            }}
          >
            <span className="text-2xl">🛎️</span>
            <span className="font-semibold text-base" style={{ color: "var(--stitch-on-surface)" }}>
              Waiter App
            </span>
            <span className="text-sm" style={{ color: "var(--stitch-on-surface-variant)" }}>
              Ready orders · Service requests
            </span>
          </Link>
        </div>

        <div
          className="rounded-2xl border p-6 text-left"
          style={{
            borderColor: "var(--stitch-outline-variant)",
            background: "var(--stitch-surface-container-low)",
          }}
        >
          <p
            className="text-xs font-semibold uppercase tracking-widest mb-3"
            style={{ color: "var(--stitch-primary)" }}
          >
            Demo Credentials
          </p>
          <div className="space-y-2 text-sm" style={{ color: "var(--stitch-on-surface-variant)" }}>
            <div className="flex justify-between gap-4">
              <span>L&apos;Atelier Velouté</span>
              <code className="text-xs" style={{ color: "var(--stitch-on-surface)" }}>
                claire@veloute.dining / Veloute2026!
              </code>
            </div>
            <div className="flex justify-between gap-4">
              <span>Trattoria Sienna</span>
              <code className="text-xs" style={{ color: "var(--stitch-on-surface)" }}>
                giulia@sienna.dining / Sienna2026!
              </code>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
