"use client";

import { BarChart3, TrendingUp, Utensils, DollarSign } from "lucide-react";

interface OrderItem {
  name: string;
  quantity: number;
  unitPrice: number;
}

interface AnalyticsOrder {
  _id: string;
  total: number;
  tableNumber: string;
  status: string;
  items: OrderItem[];
  createdAt: string;
}

interface AnalyticsDashboardProps {
  orders: AnalyticsOrder[];
}

export default function AnalyticsDashboard({ orders }: AnalyticsDashboardProps) {
  const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);
  const avgOrderValue = orders.length > 0 ? totalRevenue / orders.length : 0;

  // Top dishes
  const dishCounts: Record<string, { count: number; revenue: number }> = {};
  for (const order of orders) {
    for (const item of order.items) {
      if (!dishCounts[item.name]) dishCounts[item.name] = { count: 0, revenue: 0 };
      dishCounts[item.name].count += item.quantity;
      dishCounts[item.name].revenue += item.unitPrice * item.quantity;
    }
  }
  const topDishes = Object.entries(dishCounts)
    .sort(([, a], [, b]) => b.count - a.count)
    .slice(0, 10);

  // Revenue by table
  const tableRevenue: Record<string, number> = {};
  for (const order of orders) {
    tableRevenue[order.tableNumber] = (tableRevenue[order.tableNumber] ?? 0) + order.total;
  }
  const topTables = Object.entries(tableRevenue)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10);

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6" style={{ background: "var(--stitch-surface)" }}>
      <div>
        <h1
          className="text-2xl font-bold"
          style={{ fontFamily: "var(--font-playfair)", color: "var(--stitch-on-surface)" }}
        >
          Analytics & Sales
        </h1>
        <p className="text-sm mt-1" style={{ color: "var(--stitch-on-surface-variant)" }}>
          Based on {orders.length} completed orders
        </p>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Revenue", value: `₹${totalRevenue.toFixed(2)}`, icon: DollarSign },
          { label: "Total Orders", value: orders.length, icon: BarChart3 },
          { label: "Avg Order Value", value: `₹${avgOrderValue.toFixed(2)}`, icon: TrendingUp },
          { label: "Unique Dishes Sold", value: Object.keys(dishCounts).length, icon: Utensils },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border p-5"
            style={{
              background: "var(--stitch-surface-container)",
              borderColor: "var(--stitch-outline-variant)",
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--stitch-on-surface-variant)" }}>
                {card.label}
              </p>
              <card.icon className="w-4 h-4" style={{ color: "var(--stitch-primary)" }} />
            </div>
            <p className="text-2xl font-bold" style={{ color: "var(--stitch-on-surface)", fontFamily: "var(--font-playfair)" }}>
              {card.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Dishes */}
        <div
          className="rounded-2xl border p-5"
          style={{
            background: "var(--stitch-surface-container-low)",
            borderColor: "var(--stitch-outline-variant)",
          }}
        >
          <h2 className="text-base font-bold mb-4" style={{ color: "var(--stitch-on-surface)", fontFamily: "var(--font-playfair)" }}>
            Top Selling Dishes
          </h2>
          {topDishes.length === 0 ? (
            <p className="text-sm text-center py-8" style={{ color: "var(--stitch-on-surface-variant)" }}>No data yet</p>
          ) : (
            <ul className="space-y-3">
              {topDishes.map(([name, data], i) => (
                <li key={name} className="flex items-center gap-3">
                  <span
                    className="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold shrink-0"
                    style={{ background: "var(--stitch-primary-container)", color: "var(--stitch-primary)" }}
                  >
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate" style={{ color: "var(--stitch-on-surface)" }}>{name}</p>
                    <div
                      className="mt-1 h-1.5 rounded-full"
                      style={{
                        background: "var(--stitch-surface-container-high)",
                      }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(data.count / (topDishes[0]?.[1]?.count ?? 1)) * 100}%`,
                          background: "var(--stitch-primary)",
                        }}
                      />
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-semibold" style={{ color: "var(--stitch-on-surface)" }}>{data.count}×</p>
                    <p className="text-xs" style={{ color: "var(--stitch-on-surface-variant)" }}>${data.revenue.toFixed(0)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Top Tables */}
        <div
          className="rounded-2xl border p-5"
          style={{
            background: "var(--stitch-surface-container-low)",
            borderColor: "var(--stitch-outline-variant)",
          }}
        >
          <h2 className="text-base font-bold mb-4" style={{ color: "var(--stitch-on-surface)", fontFamily: "var(--font-playfair)" }}>
            Top Tables by Revenue
          </h2>
          {topTables.length === 0 ? (
            <p className="text-sm text-center py-8" style={{ color: "var(--stitch-on-surface-variant)" }}>No data yet</p>
          ) : (
            <ul className="space-y-3">
              {topTables.map(([tableNum, revenue]) => (
                <li key={tableNum} className="flex items-center gap-3">
                  <span
                    className="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold shrink-0"
                    style={{ background: "var(--stitch-secondary-container)", color: "var(--stitch-secondary)" }}
                  >
                    {tableNum}
                  </span>
                  <div className="flex-1">
                    <p className="text-xs" style={{ color: "var(--stitch-on-surface-variant)" }}>Table {tableNum}</p>
                    <div
                      className="mt-1 h-1.5 rounded-full"
                      style={{ background: "var(--stitch-surface-container-high)" }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(revenue / (topTables[0]?.[1] ?? 1)) * 100}%`,
                          background: "var(--stitch-secondary)",
                        }}
                      />
                    </div>
                  </div>
                  <span className="text-sm font-semibold shrink-0" style={{ color: "var(--stitch-on-surface)" }}>
                    ${revenue.toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
