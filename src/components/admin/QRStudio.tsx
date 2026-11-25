"use client";

import { useState } from "react";
import { Download, QrCode, RefreshCw } from "lucide-react";

interface TableQr {
  _id: string;
  number: string;
  label?: string;
  status: string;
  qrToken: string;
  qrDataUrl: string;
}

interface QRStudioProps {
  tables: TableQr[];
  restaurantSlug: string;
}

export default function QRStudio({ tables, restaurantSlug }: QRStudioProps) {
  const [selected, setSelected] = useState<TableQr | null>(tables[0] ?? null);
  const [regenerating, setRegenerating] = useState<string | null>(null);

  async function regenerate(tableId: string) {
    setRegenerating(tableId);
    try {
      await fetch(`/api/tables/${tableId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ regenerateQr: true }),
      });
      window.location.reload();
    } finally {
      setRegenerating(null);
    }
  }

  function downloadQr(table: TableQr) {
    const a = document.createElement("a");
    a.href = table.qrDataUrl;
    a.download = `table-${table.number}-qr.png`;
    a.click();
  }

  return (
    <div className="p-6 max-w-6xl mx-auto" style={{ background: "var(--stitch-surface)" }}>
      <div className="mb-6">
        <h1
          className="text-2xl font-bold"
          style={{ fontFamily: "var(--font-playfair)", color: "var(--stitch-on-surface)" }}
        >
          QR Code Studio
        </h1>
        <p className="text-sm mt-1" style={{ color: "var(--stitch-on-surface-variant)" }}>
          Generate and download QR codes for each table
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Table list */}
        <div
          className="rounded-2xl border overflow-hidden"
          style={{
            background: "var(--stitch-surface-container-low)",
            borderColor: "var(--stitch-outline-variant)",
          }}
        >
          <div
            className="px-4 py-3 border-b text-xs font-bold uppercase tracking-widest"
            style={{
              borderColor: "var(--stitch-outline-variant)",
              color: "var(--stitch-on-surface-variant)",
            }}
          >
            All Tables ({tables.length})
          </div>
          <ul className="divide-y" style={{ borderColor: "var(--stitch-outline-variant)" }}>
            {tables.map((table) => (
              <li key={table._id}>
                <button
                  onClick={() => setSelected(table)}
                  className="w-full px-4 py-3 flex items-center justify-between text-left transition-colors"
                  style={{
                    background:
                      selected?._id === table._id
                        ? "var(--stitch-primary-container)"
                        : "transparent",
                  }}
                >
                  <div>
                    <p
                      className="text-sm font-semibold"
                      style={{
                        color:
                          selected?._id === table._id
                            ? "var(--stitch-on-primary-container)"
                            : "var(--stitch-on-surface)",
                      }}
                    >
                      Table {table.number}
                    </p>
                    {table.label && (
                      <p className="text-xs" style={{ color: "var(--stitch-on-surface-variant)" }}>
                        {table.label}
                      </p>
                    )}
                  </div>
                  <QrCode className="w-4 h-4 shrink-0" style={{ color: "var(--stitch-primary)" }} />
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* QR Preview */}
        <div className="lg:col-span-2">
          {selected ? (
            <div
              className="rounded-2xl border p-6 flex flex-col items-center gap-6"
              style={{
                background: "var(--stitch-surface-container-low)",
                borderColor: "var(--stitch-outline-variant)",
              }}
            >
              <div className="text-center">
                <h2
                  className="text-xl font-bold"
                  style={{ fontFamily: "var(--font-playfair)", color: "var(--stitch-on-surface)" }}
                >
                  Table {selected.number}
                  {selected.label ? ` — ${selected.label}` : ""}
                </h2>
                <p className="text-xs mt-1" style={{ color: "var(--stitch-on-surface-variant)" }}>
                  {process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/t/{selected.qrToken}
                </p>
              </div>

              {/* QR image */}
              <div
                className="p-6 rounded-2xl"
                style={{ background: "white" }}
              >
                {selected.qrDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={selected.qrDataUrl}
                    alt={`QR code for table ${selected.number}`}
                    className="w-48 h-48"
                  />
                ) : (
                  <div
                    className="w-48 h-48 flex items-center justify-center rounded-xl"
                    style={{ background: "var(--stitch-surface-container)" }}
                  >
                    <QrCode className="w-16 h-16" style={{ color: "var(--stitch-on-surface-variant)" }} />
                  </div>
                )}
              </div>

              {/* Scan URL */}
              <div
                className="w-full rounded-xl p-3 text-center text-xs font-mono break-all"
                style={{
                  background: "var(--stitch-surface-container)",
                  color: "var(--stitch-on-surface-variant)",
                }}
              >
                /r/{restaurantSlug}/table/{selected.number}?token={selected.qrToken}
              </div>

              {/* Actions */}
              <div className="flex gap-3 w-full">
                <button
                  onClick={() => downloadQr(selected)}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold"
                  style={{ background: "var(--stitch-primary)", color: "var(--stitch-on-primary)" }}
                >
                  <Download className="w-4 h-4" /> Download PNG
                </button>
                <button
                  onClick={() => regenerate(selected._id)}
                  disabled={regenerating === selected._id}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-opacity disabled:opacity-60"
                  style={{
                    background: "var(--stitch-surface-container-high)",
                    color: "var(--stitch-on-surface)",
                  }}
                >
                  <RefreshCw className={`w-4 h-4 ${regenerating === selected._id ? "animate-spin" : ""}`} />
                  Regenerate
                </button>
              </div>
            </div>
          ) : (
            <div
              className="rounded-2xl border p-10 text-center"
              style={{
                background: "var(--stitch-surface-container)",
                borderColor: "var(--stitch-outline-variant)",
              }}
            >
              <QrCode className="w-12 h-12 mx-auto mb-4" style={{ color: "var(--stitch-on-surface-variant)" }} />
              <p className="text-sm" style={{ color: "var(--stitch-on-surface-variant)" }}>
                Select a table to preview its QR code
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
