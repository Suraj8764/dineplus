"use client";

import { useState } from "react";
import { Eye, EyeOff, Trash2 } from "lucide-react";

interface Category {
  _id: string;
  name: string;
  displayOrder: number;
  isActive: boolean;
}

interface MenuItem {
  _id: string;
  name: string;
  description: string;
  basePrice: number;
  categoryId: string;
  isAvailable: boolean;
  isVegetarian: boolean;
  isVegan: boolean;
  imageUrl?: string;
  dietaryTags: string[];
}

interface MenuManagerProps {
  categories: Category[];
  items: MenuItem[];
}

export default function MenuManager({ categories, items: initialItems }: MenuManagerProps) {
  const [items, setItems] = useState<MenuItem[]>(initialItems);
  const [selectedCat, setSelectedCat] = useState<string>(categories[0]?._id ?? "all");

  async function toggleAvailability(itemId: string, current: boolean) {
    await fetch(`/api/menu/${itemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: !current }),
    });
    setItems((prev) =>
      prev.map((m) => (m._id === itemId ? { ...m, isAvailable: !current } : m))
    );
  }

  async function deleteItem(itemId: string) {
    if (!confirm("Delete this menu item?")) return;
    await fetch(`/api/menu/${itemId}`, { method: "DELETE" });
    setItems((prev) => prev.filter((m) => m._id !== itemId));
  }

  const displayedItems =
    selectedCat === "all"
      ? items
      : items.filter((m) => m.categoryId === selectedCat);

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6" style={{ background: "var(--stitch-surface)" }}>
      <div className="flex items-center justify-between">
        <div>
          <h1
            className="text-2xl font-bold"
            style={{ fontFamily: "var(--font-playfair)", color: "var(--stitch-on-surface)" }}
          >
            Menu & Categories
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--stitch-on-surface-variant)" }}>
            {items.length} items across {categories.length} categories
          </p>
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        <button
          onClick={() => setSelectedCat("all")}
          className="px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap shrink-0"
          style={{
            background: selectedCat === "all" ? "var(--stitch-primary)" : "var(--stitch-surface-container)",
            color: selectedCat === "all" ? "var(--stitch-on-primary)" : "var(--stitch-on-surface-variant)",
          }}
        >
          All ({items.length})
        </button>
        {categories.map((cat) => {
          const count = items.filter((m) => m.categoryId === cat._id).length;
          return (
            <button
              key={cat._id}
              onClick={() => setSelectedCat(cat._id)}
              className="px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap shrink-0"
              style={{
                background: selectedCat === cat._id ? "var(--stitch-primary)" : "var(--stitch-surface-container)",
                color: selectedCat === cat._id ? "var(--stitch-on-primary)" : "var(--stitch-on-surface-variant)",
              }}
            >
              {cat.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Items list */}
      <div className="space-y-3">
        {displayedItems.length === 0 ? (
          <div
            className="rounded-2xl border p-10 text-center"
            style={{ background: "var(--stitch-surface-container)", borderColor: "var(--stitch-outline-variant)" }}
          >
            <p className="text-sm" style={{ color: "var(--stitch-on-surface-variant)" }}>
              No items in this category
            </p>
          </div>
        ) : (
          displayedItems.map((item) => (
            <div
              key={item._id}
              className="rounded-2xl border p-4 flex items-center gap-4"
              style={{
                background: "var(--stitch-surface-container-low)",
                borderColor: "var(--stitch-outline-variant)",
                opacity: item.isAvailable ? 1 : 0.6,
              }}
            >
              {/* Image placeholder */}
              <div
                className="w-14 h-14 rounded-xl shrink-0 overflow-hidden flex items-center justify-center"
                style={{ background: "var(--stitch-surface-container-high)" }}
              >
                {item.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-xl">🍽️</span>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <p className="text-sm font-semibold" style={{ color: "var(--stitch-on-surface)" }}>
                    {item.name}
                  </p>
                  {item.isVegetarian && (
                    <span className="px-1.5 py-0.5 rounded text-xs" style={{ background: "#bceecb", color: "#346247" }}>VEG</span>
                  )}
                  {item.isVegan && (
                    <span className="px-1.5 py-0.5 rounded text-xs" style={{ background: "#bceecb", color: "#002110" }}>VEGAN</span>
                  )}
                </div>
                <p className="text-xs truncate" style={{ color: "var(--stitch-on-surface-variant)" }}>
                  {item.description}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="text-sm font-bold" style={{ color: "var(--stitch-primary)" }}>
                  ${item.basePrice.toFixed(2)}
                </span>
                <button
                  onClick={() => toggleAvailability(item._id, item.isAvailable)}
                  className="p-1.5 rounded-lg transition-opacity hover:opacity-70"
                  title={item.isAvailable ? "Mark unavailable" : "Mark available"}
                >
                  {item.isAvailable
                    ? <Eye className="w-4 h-4" style={{ color: "var(--stitch-tertiary)" }} />
                    : <EyeOff className="w-4 h-4" style={{ color: "var(--stitch-on-surface-variant)" }} />
                  }
                </button>
                <button
                  onClick={() => deleteItem(item._id)}
                  className="p-1.5 rounded-lg transition-opacity hover:opacity-70"
                  title="Delete item"
                >
                  <Trash2 className="w-4 h-4" style={{ color: "var(--stitch-error)" }} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
