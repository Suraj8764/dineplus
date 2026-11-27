"use client";

import { useState } from "react";
import { Save, Palette, Type, ToggleLeft, ToggleRight } from "lucide-react";

interface BrandSettings {
  primaryColor: string;
  accentColor: string;
  surfaceColor: string;
  fontPairing: string;
  borderRadius: string;
  cardStyle: string;
  enableWaiterCall: boolean;
  enableBillRequest: boolean;
  enableSpecialInstructions: boolean;
  enableTableReservation: boolean;
  enableLoyaltyPoints: boolean;
  enableSommelierCall: boolean;
}

interface BrandStudioProps {
  settings: BrandSettings | null;
  restaurantName: string;
  restaurantInfo?: {
    address: string;
    phone: string;
    taxRate: number;
    serviceChargeRate: number;
  };
}

const THEME_PRESETS = [
  {
    name: "Velouté Ivory",
    emoji: "🍶",
    primary: "#a03400",
    accent: "#346247",
    surface: "#fffbf9",
    description: "Warm terracotta & sage",
  },
  {
    name: "Noir Charcoal",
    emoji: "🌑",
    primary: "#e2632b",
    accent: "#4ade80",
    surface: "#121110",
    description: "Dark elegance",
  },
  {
    name: "Tuscan Clay",
    emoji: "🏺",
    primary: "#c24b18",
    accent: "#a0522d",
    surface: "#fdf8f4",
    description: "Mediterranean warmth",
  },
  {
    name: "Kyoto Minimal",
    emoji: "🌸",
    primary: "#8b4f71",
    accent: "#2e7d7d",
    surface: "#fafaf9",
    description: "Zen restraint",
  },
];

const FONT_PAIRINGS = [
  { value: "playfair_jakarta", label: "Playfair + Jakarta (Editorial)" },
  { value: "cinzel_outfit", label: "Cinzel + Outfit (Classical)" },
  { value: "inter_inter", label: "Inter + Inter (Modern Clean)" },
];

function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <div className="flex items-center justify-between py-3 border-b last:border-0" style={{ borderColor: "var(--stitch-outline-variant)" }}>
      <span className="text-sm" style={{ color: "var(--stitch-on-surface)" }}>{label}</span>
      <button
        onClick={() => onChange(!value)}
        className="transition-colors"
      >
        {value
          ? <ToggleRight className="w-8 h-8" style={{ color: "var(--stitch-primary)" }} />
          : <ToggleLeft className="w-8 h-8" style={{ color: "var(--stitch-on-surface-variant)" }} />
        }
      </button>
    </div>
  );
}

export default function BrandStudio({ settings, restaurantName, restaurantInfo }: BrandStudioProps) {
  const defaults: BrandSettings = {
    primaryColor: "#a03400",
    accentColor: "#346247",
    surfaceColor: "#fffbf9",
    fontPairing: "playfair_jakarta",
    borderRadius: "rounded",
    cardStyle: "elevated",
    enableWaiterCall: true,
    enableBillRequest: true,
    enableSpecialInstructions: true,
    enableTableReservation: false,
    enableLoyaltyPoints: false,
    enableSommelierCall: false,
  };

  const [form, setForm] = useState<BrandSettings>(settings ?? defaults);
  const [address, setAddress] = useState(restaurantInfo?.address ?? "Downtown Hospitality District");
  const [phone, setPhone] = useState(restaurantInfo?.phone ?? "+91 98765 43210");
  const [taxPercent, setTaxPercent] = useState(String((restaurantInfo?.taxRate ?? 0.05) * 100));
  const [serviceChargePercent, setServiceChargePercent] = useState(String((restaurantInfo?.serviceChargeRate ?? 0) * 100));

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  function applyPreset(preset: typeof THEME_PRESETS[0]) {
    setForm((prev) => ({
      ...prev,
      primaryColor: preset.primary,
      accentColor: preset.accent,
      surfaceColor: preset.surface,
    }));
  }

  async function handleSave() {
    setSaving(true);
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        address: address.trim(),
        phone: phone.trim(),
        taxRate: parseFloat(taxPercent) / 100,
        serviceChargeRate: parseFloat(serviceChargePercent) / 100,
      }),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8" style={{ background: "var(--stitch-surface)" }}>
      <div className="flex items-center justify-between">
        <div>
          <h1
            className="text-2xl font-bold"
            style={{ fontFamily: "var(--font-playfair)", color: "var(--stitch-on-surface)" }}
          >
            Brand Studio
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--stitch-on-surface-variant)" }}>
            Customize {restaurantName}&apos;s visual identity & feature toggles
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60"
          style={{ background: saved ? "var(--stitch-tertiary)" : "var(--stitch-primary)", color: "var(--stitch-on-primary)" }}
        >
          <Save className="w-4 h-4" />
          {saving ? "Saving…" : saved ? "Saved ✓" : "Save & Publish"}
        </button>
      </div>

      {/* Restaurant Profile & Tax Configuration */}
      <section
        className="rounded-2xl border p-6 space-y-4"
        style={{ background: "var(--stitch-surface-container-low)", borderColor: "var(--stitch-outline-variant)" }}
      >
        <h2
          className="text-base font-bold flex items-center gap-2"
          style={{ color: "var(--stitch-on-surface)", fontFamily: "var(--font-playfair)" }}
        >
          <span className="material-symbols-outlined text-[20px]" style={{ color: "var(--stitch-primary)" }}>storefront</span>
          Restaurant Profile &amp; Taxation
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1 uppercase tracking-wider" style={{ color: "var(--stitch-on-surface-variant)" }}>
              Physical Address *
            </label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. 42 Promenade Road, Connaught Place"
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
              style={{ background: "var(--stitch-surface-container)", borderColor: "var(--stitch-outline-variant)" }}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1 uppercase tracking-wider" style={{ color: "var(--stitch-on-surface-variant)" }}>
              Contact Phone Number *
            </label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. +91 98765 43210"
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
              style={{ background: "var(--stitch-surface-container)", borderColor: "var(--stitch-outline-variant)" }}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1 uppercase tracking-wider" style={{ color: "var(--stitch-on-surface-variant)" }}>
              GST Tax Percentage (%)
            </label>
            <input
              type="number"
              min="0"
              max="28"
              step="0.1"
              value={taxPercent}
              onChange={(e) => setTaxPercent(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
              style={{ background: "var(--stitch-surface-container)", borderColor: "var(--stitch-outline-variant)" }}
            />
            <span className="text-[11px] text-on-surface-variant mt-0.5 block">Applied to customer food orders (Standard 5% GST in India)</span>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1 uppercase tracking-wider" style={{ color: "var(--stitch-on-surface-variant)" }}>
              Service Charge Percentage (%)
            </label>
            <input
              type="number"
              min="0"
              max="20"
              step="0.5"
              value={serviceChargePercent}
              onChange={(e) => setServiceChargePercent(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
              style={{ background: "var(--stitch-surface-container)", borderColor: "var(--stitch-outline-variant)" }}
            />
            <span className="text-[11px] text-on-surface-variant mt-0.5 block">Optional hospitality surcharge (Default 0%)</span>
          </div>
        </div>
      </section>

      {/* Theme presets */}
      <section
        className="rounded-2xl border p-6"
        style={{ background: "var(--stitch-surface-container-low)", borderColor: "var(--stitch-outline-variant)" }}
      >
        <h2
          className="text-base font-bold mb-4 flex items-center gap-2"
          style={{ color: "var(--stitch-on-surface)", fontFamily: "var(--font-playfair)" }}
        >
          <Palette className="w-5 h-5" style={{ color: "var(--stitch-primary)" }} />
          Theme Archetypes
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {THEME_PRESETS.map((preset) => (
            <button
              key={preset.name}
              onClick={() => applyPreset(preset)}
              className="rounded-xl border p-3 text-left transition-all hover:scale-[1.02]"
              style={{ background: preset.surface, borderColor: preset.primary }}
            >
              <span className="text-2xl block mb-1">{preset.emoji}</span>
              <p className="text-xs font-bold" style={{ color: preset.primary }}>{preset.name}</p>
              <p className="text-xs" style={{ color: "#635d5c" }}>{preset.description}</p>
              <div className="flex gap-1 mt-2">
                <div className="w-4 h-4 rounded-full" style={{ background: preset.primary }} />
                <div className="w-4 h-4 rounded-full" style={{ background: preset.accent }} />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Colors */}
      <section
        className="rounded-2xl border p-6 space-y-4"
        style={{ background: "var(--stitch-surface-container-low)", borderColor: "var(--stitch-outline-variant)" }}
      >
        <h2 className="text-base font-bold" style={{ color: "var(--stitch-on-surface)", fontFamily: "var(--font-playfair)" }}>
          Color Architecture
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: "Primary Brand Color", key: "primaryColor" as const },
            { label: "Accent / Success Color", key: "accentColor" as const },
            { label: "Surface / Background", key: "surfaceColor" as const },
          ].map(({ label, key }) => (
            <div key={key}>
              <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: "var(--stitch-on-surface-variant)" }}>
                {label}
              </label>
              <div className="flex gap-2 items-center">
                <input
                  type="color"
                  value={form[key]}
                  onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
                  className="w-10 h-10 rounded-lg border cursor-pointer"
                  style={{ borderColor: "var(--stitch-outline-variant)" }}
                />
                <input
                  type="text"
                  value={form[key]}
                  onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
                  className="flex-1 px-3 py-2 rounded-xl border text-sm font-mono"
                  style={{ background: "var(--stitch-surface-container)", borderColor: "var(--stitch-outline-variant)", color: "var(--stitch-on-surface)" }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Typography */}
      <section
        className="rounded-2xl border p-6 space-y-4"
        style={{ background: "var(--stitch-surface-container-low)", borderColor: "var(--stitch-outline-variant)" }}
      >
        <h2 className="text-base font-bold flex items-center gap-2" style={{ color: "var(--stitch-on-surface)", fontFamily: "var(--font-playfair)" }}>
          <Type className="w-5 h-5" style={{ color: "var(--stitch-primary)" }} />
          Typography
        </h2>
        <div>
          <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: "var(--stitch-on-surface-variant)" }}>
            Font Pairing
          </label>
          <select
            value={form.fontPairing}
            onChange={(e) => setForm((prev) => ({ ...prev, fontPairing: e.target.value }))}
            className="w-full px-3 py-2.5 rounded-xl border text-sm"
            style={{ background: "var(--stitch-surface-container)", borderColor: "var(--stitch-outline-variant)", color: "var(--stitch-on-surface)" }}
          >
            {FONT_PAIRINGS.map((fp) => (
              <option key={fp.value} value={fp.value}>{fp.label}</option>
            ))}
          </select>
        </div>
      </section>

      {/* Feature Toggles */}
      <section
        className="rounded-2xl border p-6"
        style={{ background: "var(--stitch-surface-container-low)", borderColor: "var(--stitch-outline-variant)" }}
      >
        <h2 className="text-base font-bold mb-2" style={{ color: "var(--stitch-on-surface)", fontFamily: "var(--font-playfair)" }}>
          Patron Feature Modules
        </h2>
        <Toggle value={form.enableWaiterCall} onChange={(v) => setForm((p) => ({ ...p, enableWaiterCall: v }))} label="Waiter Call Button" />
        <Toggle value={form.enableBillRequest} onChange={(v) => setForm((p) => ({ ...p, enableBillRequest: v }))} label="Bill Request" />
        <Toggle value={form.enableSpecialInstructions} onChange={(v) => setForm((p) => ({ ...p, enableSpecialInstructions: v }))} label="Special Instructions on Orders" />
        <Toggle value={form.enableSommelierCall} onChange={(v) => setForm((p) => ({ ...p, enableSommelierCall: v }))} label="Sommelier Call" />
        <Toggle value={form.enableTableReservation} onChange={(v) => setForm((p) => ({ ...p, enableTableReservation: v }))} label="Table Reservation" />
        <Toggle value={form.enableLoyaltyPoints} onChange={(v) => setForm((p) => ({ ...p, enableLoyaltyPoints: v }))} label="Loyalty Points" />
      </section>
    </div>
  );
}
