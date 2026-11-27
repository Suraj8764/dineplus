"use client";

import { useState } from "react";

type TableStatus =
  | "available"
  | "occupied"
  | "order_new"
  | "preparing"
  | "ready"
  | "call_waiter"
  | "bill_requested"
  | "dirty";

interface TableData {
  _id: string;
  tableNumber: string;
  label?: string;
  status: string;
  capacity: number;
  zone?: string;
  activeOrderStatus?: string;
}

interface TableManagerProps {
  tables: TableData[];
}

const STATUS_STYLES: Record<string, { bg: string; color: string; label: string }> = {
  available: { bg: "#bceecb", color: "#346247", label: "Available" },
  occupied: { bg: "#ffdbcf", color: "#a03400", label: "Occupied" },
  order_new: { bg: "#ffdbcf", color: "#a03400", label: "New Order" },
  preparing: { bg: "#ffb59b", color: "#c24b18", label: "Preparing" },
  ready: { bg: "#a0d2b0", color: "#346247", label: "Ready to Serve" },
  call_waiter: { bg: "#ffdad6", color: "#ba1a1a", label: "Waiter Called" },
  bill_requested: { bg: "#ffdad6", color: "#ba1a1a", label: "Bill Requested" },
  dirty: { bg: "#ffdad6", color: "#ba1a1a", label: "Needs Cleaning" },
};

export default function TableManager({ tables: initialTables }: TableManagerProps) {
  const [tables, setTables] = useState<TableData[]>(initialTables);
  const [creating, setCreating] = useState(false);
  const [newNumber, setNewNumber] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newCapacity, setNewCapacity] = useState("4");
  const [newZone, setNewZone] = useState("Indoor Salon");
  const [saving, setSaving] = useState(false);

  async function updateStatus(tableId: string, status: TableStatus) {
    await fetch(`/api/tables/${tableId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setTables((prev) =>
      prev.map((t) => (t._id === tableId ? { ...t, status } : t))
    );
  }

  async function createTable() {
    setSaving(true);
    const num = newNumber.trim() || String(tables.length + 1).padStart(2, "0");
    const res = await fetch("/api/tables", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tableNumber: num,
        label: newLabel || `Table ${num}`,
        capacity: parseInt(newCapacity, 10),
        zone: newZone,
      }),
    });
    if (res.ok) {
      window.location.reload();
    }
    setSaving(false);
    setCreating(false);
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6" style={{ background: "var(--stitch-surface)" }}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1
            className="text-2xl font-bold"
            style={{ fontFamily: "var(--font-playfair)", color: "var(--stitch-on-surface)" }}
          >
            Table Management
          </h1>
          <p className="text-sm mt-0.5" style={{ color: "var(--stitch-on-surface-variant)" }}>
            {tables.length} tables · {tables.filter((t) => t.status === "available").length} available
          </p>
        </div>
        <button
          onClick={() => setCreating(true)}
          className="px-4 py-2 rounded-xl text-sm font-semibold"
          style={{ background: "var(--stitch-primary)", color: "var(--stitch-on-primary)" }}
        >
          + Add Table
        </button>
      </div>

      {/* Create form */}
      {creating && (
        <div
          className="rounded-2xl border p-5 space-y-4"
          style={{
            background: "var(--stitch-surface-container-low)",
            borderColor: "var(--stitch-outline-variant)",
          }}
        >
          <h2 className="text-base font-bold" style={{ color: "var(--stitch-on-surface)" }}>
            Add New Table
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: "var(--stitch-on-surface-variant)" }}>
                Table Number
              </label>
              <input
                value={newNumber}
                onChange={(e) => setNewNumber(e.target.value)}
                placeholder="e.g. 15"
                className="w-full px-3 py-2 rounded-xl border text-sm"
                style={{ background: "var(--stitch-surface-container)", borderColor: "var(--stitch-outline-variant)", color: "var(--stitch-on-surface)" }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: "var(--stitch-on-surface-variant)" }}>
                Label
              </label>
              <input
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="e.g. Courtyard Alcove"
                className="w-full px-3 py-2 rounded-xl border text-sm"
                style={{ background: "var(--stitch-surface-container)", borderColor: "var(--stitch-outline-variant)", color: "var(--stitch-on-surface)" }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: "var(--stitch-on-surface-variant)" }}>
                Capacity
              </label>
              <input
                type="number"
                value={newCapacity}
                onChange={(e) => setNewCapacity(e.target.value)}
                min="1"
                max="24"
                className="w-full px-3 py-2 rounded-xl border text-sm"
                style={{ background: "var(--stitch-surface-container)", borderColor: "var(--stitch-outline-variant)", color: "var(--stitch-on-surface)" }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: "var(--stitch-on-surface-variant)" }}>
                Zone
              </label>
              <input
                value={newZone}
                onChange={(e) => setNewZone(e.target.value)}
                placeholder="Indoor Salon"
                className="w-full px-3 py-2 rounded-xl border text-sm"
                style={{ background: "var(--stitch-surface-container)", borderColor: "var(--stitch-outline-variant)", color: "var(--stitch-on-surface)" }}
              />
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={createTable}
              disabled={saving}
              className="px-5 py-2 rounded-xl text-sm font-semibold disabled:opacity-60"
              style={{ background: "var(--stitch-primary)", color: "var(--stitch-on-primary)" }}
            >
              {saving ? "Creating…" : "Save Table"}
            </button>
            <button
              onClick={() => setCreating(false)}
              className="px-5 py-2 rounded-xl text-sm font-semibold"
              style={{ background: "var(--stitch-surface-container-high)", color: "var(--stitch-on-surface)" }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Tables grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {tables.map((table) => {
          const style = STATUS_STYLES[table.status] ?? STATUS_STYLES.available;
          return (
            <div
              key={table._id}
              className="rounded-2xl border p-4 flex flex-col gap-3"
              style={{
                background: "var(--stitch-surface-container-low)",
                borderColor: "var(--stitch-outline-variant)",
              }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-lg font-bold" style={{ color: "var(--stitch-on-surface)", fontFamily: "var(--font-playfair)" }}>
                    Table {table.tableNumber}
                  </p>
                  {table.label && (
                    <p className="text-xs" style={{ color: "var(--stitch-on-surface-variant)" }}>
                      {table.label}
                    </p>
                  )}
                </div>
                <span
                  className="px-2 py-0.5 rounded-full text-xs font-semibold"
                  style={{ background: style.bg, color: style.color }}
                >
                  {style.label}
                </span>
              </div>
              <p className="text-xs" style={{ color: "var(--stitch-on-surface-variant)" }}>
                {table.capacity} seats · {table.zone || "Main Dining"}
                {table.activeOrderStatus && (
                  <> · <span style={{ color: "var(--stitch-primary)" }}>Order: {table.activeOrderStatus}</span></>
                )}
              </p>
              <select
                value={table.status}
                onChange={(e) => updateStatus(table._id, e.target.value as TableStatus)}
                className="w-full px-2 py-1.5 rounded-lg border text-xs"
                style={{
                  background: "var(--stitch-surface-container)",
                  borderColor: "var(--stitch-outline-variant)",
                  color: "var(--stitch-on-surface)",
                }}
              >
                {Object.entries(STATUS_STYLES).map(([val, { label }]) => (
                  <option key={val} value={val}>{label}</option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
    </div>
  );
}
