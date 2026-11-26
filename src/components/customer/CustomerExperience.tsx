"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  Droplets,
  Headset,
  Mic,
  Moon,
  Plus,
  ReceiptText,
  Search,
  Sparkles,
  Sun,
  Trees,
  UtensilsCrossed,
  Wifi,
  Wine,
} from "lucide-react";
import { getSocket } from "@/lib/socket-client";
import { computeThemeStyleVars } from "@/lib/theme-presets";
import type {
  MenuCategoryDTO,
  MenuItemDTO,
  OrderDTO,
  RestaurantDTO,
  RestaurantSettingsDTO,
  ServiceRequestDTO,
  TableDTO,
} from "@/types/platform";
import { CartSheet } from "./CartSheet";
import { DishDetailSheet, type CartItemInput } from "./DishDetailSheet";

interface CustomerExperienceProps {
  initialRestaurant: RestaurantDTO;
  initialSettings: RestaurantSettingsDTO | null;
  initialTable: TableDTO;
  initialCategories: MenuCategoryDTO[];
  initialItems: MenuItemDTO[];
}

type BottomTab = "menu" | "kitchen-live" | "cellar" | "service";

const STATUS_STEPS = [
  { key: "pending", label: "Order Sent" },
  { key: "accepted", label: "Host Accepted" },
  { key: "preparing", label: "Kitchen Firing" },
  { key: "ready", label: "Ready for Table" },
  { key: "served", label: "Served" },
];

export function CustomerExperience({
  initialRestaurant,
  initialSettings,
  initialTable,
  initialCategories,
  initialItems,
}: CustomerExperienceProps) {
  const [restaurant, setRestaurant] = useState<RestaurantDTO>(initialRestaurant);
  const [settings, setSettings] = useState<RestaurantSettingsDTO | null>(
    initialSettings
  );
  const [table, setTable] = useState<TableDTO>(initialTable);
  const [categories, setCategories] =
    useState<MenuCategoryDTO[]>(initialCategories);
  const [items, setItems] = useState<MenuItemDTO[]>(initialItems);
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [serviceRequests, setServiceRequests] = useState<ServiceRequestDTO[]>(
    []
  );

  const [darkMode, setDarkMode] = useState<boolean>(
    Boolean(initialSettings?.defaultDarkMode)
  );
  const [activeTab, setActiveTab] = useState<BottomTab>("menu");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("all");
  const [dietaryFilter, setDietaryFilter] = useState<string | null>(null);

  const [selectedDish, setSelectedDish] = useState<MenuItemDTO | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartItemInput[]>([]);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [guestSessionId] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const storageKey = `veloute_guest_${initialRestaurant.slug}_${initialTable.tableNumber}`;
      const existing = window.localStorage.getItem(storageKey);
      if (existing) return existing;
      const fresh = `guest-${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem(storageKey, fresh);
      return fresh;
    }
    return `guest-${initialTable.tableNumber}`;
  });

  // Payment / Bill states
  const [billTipPercent, setBillTipPercent] = useState(15);
  const [splitCount, setSplitCount] = useState(1);
  const [payingBill, setPayingBill] = useState(false);
  const [lastReceipt, setLastReceipt] = useState<{
    transactionRef: string;
    totalAmount: number;
    method: string;
  } | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 2800);
  }, []);

  const refreshMenu = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/public/menu?restaurantSlug=${encodeURIComponent(
          restaurant.slug
        )}&token=${encodeURIComponent(table.qrToken)}`
      );
      if (!res.ok) return;
      const data = await res.json();
      if (data.restaurant) setRestaurant(data.restaurant);
      if (data.settings) setSettings(data.settings);
      if (data.table) setTable(data.table);
      if (data.categories) setCategories(data.categories);
      if (data.items) setItems(data.items);
    } catch {
      // ignore transient network errors
    }
  }, [restaurant.slug, table.qrToken]);

  const refreshOrders = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/public/orders?restaurantSlug=${encodeURIComponent(
          restaurant.slug
        )}&tableToken=${encodeURIComponent(table.qrToken)}`
      );
      if (!res.ok) return;
      const data = await res.json();
      if (data.orders) setOrders(data.orders);
      if (data.serviceRequests) setServiceRequests(data.serviceRequests);
    } catch {
      // ignore
    }
  }, [restaurant.slug, table.qrToken]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load; component is replaced in P4
    refreshOrders();
  }, [refreshOrders]);

  // Real-time Socket.IO room subscription for this restaurant & table
  useEffect(() => {
    const socket = getSocket();
    const join = () => {
      socket.emit("join:table", {
        restaurantId: restaurant._id,
        tableId: table._id,
      });
    };
    join();
    socket.on("connect", join);

    socket.on("order:updated", (updatedOrder: OrderDTO) => {
      setOrders((prev) => {
        const exists = prev.some((o) => o._id === updatedOrder._id);
        if (exists) {
          return prev.map((o) => (o._id === updatedOrder._id ? updatedOrder : o));
        }
        return [updatedOrder, ...prev];
      });
      if (updatedOrder.status === "accepted") {
        showToast(`${updatedOrder.orderNumber} accepted by kitchen`);
      } else if (updatedOrder.status === "preparing") {
        showToast(`${updatedOrder.orderNumber} is now firing`);
      } else if (updatedOrder.status === "ready") {
        showToast(`${updatedOrder.orderNumber} is ready! Runner on the way`);
      } else if (updatedOrder.status === "served") {
        showToast(`${updatedOrder.orderNumber} served at ${table.label}`);
      }
    });

    socket.on(
      "settings:updated",
      (payload: {
        restaurant?: RestaurantDTO;
        settings?: RestaurantSettingsDTO;
      }) => {
        if (payload.restaurant) setRestaurant(payload.restaurant);
        if (payload.settings) {
          setSettings(payload.settings);
          setDarkMode(Boolean(payload.settings.defaultDarkMode));
        }
      }
    );

    socket.on("menu:updated", () => {
      refreshMenu();
    });

    socket.on("service:updated", () => {
      refreshOrders();
    });

    return () => {
      socket.off("connect", join);
      socket.off("order:updated");
      socket.off("settings:updated");
      socket.off("menu:updated");
      socket.off("service:updated");
    };
  }, [restaurant._id, table._id, table.label, refreshMenu, refreshOrders, showToast]);

  const handleServiceAction = async (
    type: ServiceRequestDTO["type"],
    note: string,
    toastText: string
  ) => {
    try {
      const res = await fetch("/api/public/service-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantSlug: restaurant.slug,
          tableToken: table.qrToken,
          guestSessionId,
          type,
          note,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setServiceRequests((prev) => [data.serviceRequest, ...prev]);
        showToast(toastText);
      } else {
        const err = await res.json();
        showToast(err.error || "Unable to send request");
      }
    } catch {
      showToast("Connection error sending request");
    }
  };

  const handleAddToCart = (entry: CartItemInput) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.cartKey === entry.cartKey);
      if (existing) {
        return prev.map((i) =>
          i.cartKey === entry.cartKey
            ? { ...i, quantity: i.quantity + entry.quantity }
            : i
        );
      }
      return [...prev, entry];
    });
    showToast(
      `${entry.menuItem.name} (${restaurant.currencySymbol}${entry.unitTotal.toFixed(
        2
      )}) added to Order`
    );
  };

  const handleQuickAddDish = (dish: MenuItemDTO) => {
    if (!dish.isAvailable) {
      showToast(`${dish.name} is currently sold out`);
      return;
    }
    if (dish.customizations.length > 0) {
      setSelectedDish(dish);
      return;
    }
    handleAddToCart({
      cartKey: `${dish._id}____nopair__`,
      menuItem: dish,
      quantity: 1,
      selectedCustomizations: [],
      addPairing: false,
      specialInstructions: "",
      unitTotal: dish.price,
    });
  };

  const handleUpdateCartQty = (cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.cartKey === cartKey ? { ...i, quantity: i.quantity + delta } : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const handleRemoveCartItem = (cartKey: string) => {
    setCart((prev) => prev.filter((i) => i.cartKey !== cartKey));
  };

  const handleSubmitOrder = async (tipPercent: number) => {
    if (cart.length === 0) return;
    setSubmittingOrder(true);
    try {
      const res = await fetch("/api/public/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantSlug: restaurant.slug,
          tableToken: table.qrToken,
          guestSessionId,
          tipPercent,
          items: cart.map((c) => ({
            menuItemId: c.menuItem._id,
            quantity: c.quantity,
            selectedCustomizations: c.selectedCustomizations.map((sc) => ({
              groupId: sc.groupId,
              optionId: sc.optionId,
            })),
            addPairing: c.addPairing,
            specialInstructions: c.specialInstructions || undefined,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not place order");
        return;
      }
      setOrders((prev) => [data.order, ...prev]);
      setCart([]);
      setCartOpen(false);
      setActiveTab("kitchen-live");
      showToast(`Order ${data.order.orderNumber} sent to restaurant host!`);
    } catch {
      showToast("Network error placing order");
    } finally {
      setSubmittingOrder(false);
    }
  };

  function loadRazorpayScript(): Promise<boolean> {
    return new Promise((resolve) => {
      if (typeof window === "undefined") return resolve(false);
      if ((window as unknown as { Razorpay?: unknown }).Razorpay) return resolve(true);
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  }

  const handleSettleBill = async () => {
    setPayingBill(true);
    try {
      const orderRes = await fetch("/api/public/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantSlug: restaurant.slug,
          tableToken: table.qrToken,
          tipPercent: billTipPercent,
          splitCount,
        }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        showToast(orderData.error || "Unable to initiate payment");
        setPayingBill(false);
        return;
      }

      const scriptLoaded = await loadRazorpayScript();

      if (!orderData.demoMode && scriptLoaded && (window as unknown as { Razorpay?: unknown }).Razorpay) {
        type RazorpayResponse = {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        };
        const RazorpayConstructor = (window as unknown as { Razorpay: new (opts: unknown) => { open: () => void } }).Razorpay;
        const rzp = new RazorpayConstructor({
          key: orderData.keyId,
          amount: orderData.amount,
          currency: orderData.currency || "INR",
          name: orderData.restaurantName || restaurant.name,
          description: `Table ${orderData.tableNumber || table.tableNumber} Dining Bill`,
          order_id: orderData.razorpayOrderId,
          theme: { color: "#9d4300" },
          handler: async function (resp: RazorpayResponse) {
            const verifyRes = await fetch("/api/public/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                restaurantSlug: restaurant.slug,
                tableToken: table.qrToken,
                tipPercent: billTipPercent,
                splitCount,
                razorpay_order_id: resp.razorpay_order_id,
                razorpay_payment_id: resp.razorpay_payment_id,
                razorpay_signature: resp.razorpay_signature,
                demoMode: false,
              }),
            });
            const verifyData = await verifyRes.json();
            if (verifyRes.ok) {
              setLastReceipt(verifyData.receipt);
              await refreshOrders();
              showToast(`Payment successful! Bill settled (${verifyData.receipt.transactionRef})`);
            } else {
              showToast(verifyData.error || "Payment verification failed");
            }
            setPayingBill(false);
          },
          modal: {
            ondismiss: function () {
              setPayingBill(false);
            },
          },
        });
        rzp.open();
        return;
      }

      // Demo/Fallback mode when keys are not configured or in dev environment
      const verifyRes = await fetch("/api/public/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantSlug: restaurant.slug,
          tableToken: table.qrToken,
          tipPercent: billTipPercent,
          splitCount,
          demoMode: true,
        }),
      });
      const verifyData = await verifyRes.json();
      if (verifyRes.ok) {
        setLastReceipt(verifyData.receipt);
        await refreshOrders();
        showToast(`Payment settled (${verifyData.receipt.transactionRef})`);
      } else {
        showToast(verifyData.error || "Unable to complete settlement");
      }
    } catch {
      showToast("Payment processing error");
    } finally {
      setPayingBill(false);
    }
  };

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (selectedCategoryId !== "all" && item.categoryId !== selectedCategoryId) {
        return false;
      }
      if (dietaryFilter && !item.dietaryTags.includes(dietaryFilter)) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${item.name} ${item.description} ${item.originBadge || ""} ${
          item.pairingNote || ""
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, selectedCategoryId, dietaryFilter, searchQuery]);

  const spotlightDish = useMemo(() => {
    if (selectedCategoryId !== "all" || searchQuery.trim() || dietaryFilter) {
      return null;
    }
    return items.find((i) => i.isSpotlight) ?? null;
  }, [items, selectedCategoryId, searchQuery, dietaryFilter]);

  const cellarItems = useMemo(() => {
    const cellarCat = categories.find((c) =>
      c.name.toLowerCase().includes("cellar")
    );
    if (!cellarCat) return items.filter((i) => i.station === "bar");
    return items.filter(
      (i) => i.categoryId === cellarCat._id || i.station === "bar"
    );
  }, [categories, items]);

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const cartTotal = cart.reduce((s, i) => s + i.unitTotal * i.quantity, 0);
  const activeOrdersCount = orders.filter(
    (o) => !["completed", "rejected", "cancelled"].includes(o.status)
  ).length;

  const unpaidOrders = orders.filter(
    (o) =>
      o.paymentStatus !== "paid" &&
      o.status !== "rejected" &&
      o.status !== "cancelled"
  );
  const unpaidSubtotal = unpaidOrders.reduce((s, o) => s + o.subtotal, 0);
  const unpaidTax = unpaidOrders.reduce((s, o) => s + o.taxAmount, 0);
  const unpaidTip =
    unpaidSubtotal *
    ((settings?.enableGratuity !== false ? billTipPercent : 0) / 100);
  const unpaidTotal = unpaidSubtotal + unpaidTax + unpaidTip;

  const themeVars = computeThemeStyleVars(settings, darkMode);

  const cardRounding =
    settings?.cardRadius === "sharp"
      ? "rounded-sm"
      : settings?.cardRadius === "pill"
      ? "rounded-2xl"
      : "rounded-xl";

  return (
    <div
      style={themeVars as React.CSSProperties}
      className={`${
        darkMode ? "dark" : ""
      } bg-surface font-body-md text-on-surface flex flex-col min-h-screen transition-colors duration-300`}
    >
      {/* Fixed Top Bar matching Stitch Customer Mobile Shell */}
      <header className="fixed top-0 left-0 right-0 z-40 pt-safe bg-surface/85 backdrop-blur-xl border-b border-outline-variant/40 shadow-[0_1px_12px_rgba(29,27,21,0.04)]">
        <div className="max-w-lg mx-auto h-20 px-gutter flex items-center justify-between">
          <div className="flex flex-col justify-center min-w-0">
            <div className="flex items-center gap-2">
              {settings?.headerMode !== "wordmark" && (
                <span className="w-7 h-7 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center font-headline-sm text-xs shrink-0">
                  {restaurant.monogram}
                </span>
              )}
              <span className="font-headline-sm text-headline-sm text-on-surface tracking-tight truncate">
                {restaurant.name}
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant truncate">
                {table.label} • {table.zone}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {settings?.enableWaiterBeacon !== false && (
              <button
                type="button"
                aria-label="Call Waiter"
                onClick={() =>
                  handleServiceAction(
                    "waiter",
                    `${table.label} • ${table.zone} requested Waiter assistance`,
                    `Attendant requested for ${table.label}`
                  )
                }
                className="w-10 h-10 flex items-center justify-center rounded-full bg-surface-container hover:bg-surface-container-high transition-colors text-primary border border-outline-variant/40"
              >
                <BellRing className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              aria-label="Toggle Evening Dark Mode"
              onClick={() => setDarkMode((d) => !d)}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-surface-container hover:bg-surface-container-high transition-colors text-on-surface border border-outline-variant/40"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <img
              alt="Guest"
              src="/images/stitch/guest-avatar.jpg"
              className="w-8 h-8 rounded-full object-cover ml-0.5 ring-1 ring-primary/40"
            />
          </div>
        </div>
      </header>

      {/* Floating Toast Notification */}
      {toastMsg && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="bg-inverse-surface text-inverse-on-surface px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2 border border-outline-variant/40 whitespace-nowrap">
            <CheckCircle2 className="w-4 h-4 text-tertiary" />
            <span className="font-label-md text-label-md">{toastMsg}</span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex flex-col w-full max-w-lg mx-auto pt-24 pb-36 px-margin gap-space-lg">
        {activeTab === "menu" && (
          <>
            {/* Welcome & Table Hospitality Context Banner */}
            <section
              className={`w-full bg-surface-container-low ${cardRounding} p-space-md shadow-sm relative overflow-hidden border border-outline-variant/40`}
            >
              <div className="flex items-start justify-between relative z-10">
                <div className="flex flex-col gap-1 pr-2">
                  <span className="font-label-sm text-label-sm uppercase tracking-widest text-primary flex items-center gap-1.5 font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                    {darkMode
                      ? "Intimate Evening Service Activated"
                      : "Intimate Service Activated"}
                  </span>
                  <h1 className="font-headline-sm text-headline-sm text-on-surface">
                    Welcome to {table.label}
                  </h1>
                  <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed mt-0.5">
                    {table.zone} • Scan-to-order dining. Tap any course to
                    personalize or request your dedicated sommelier.
                  </p>
                </div>
                <div className="w-10 h-10 rounded-full bg-surface-container border border-outline-variant/40 flex items-center justify-center text-primary shrink-0">
                  <Trees className="w-5 h-5" />
                </div>
              </div>

              {/* Quick Table Service Action Pills */}
              <div className="flex items-center gap-space-xs mt-space-md overflow-x-auto no-scrollbar pt-1">
                <button
                  type="button"
                  onClick={() =>
                    handleServiceAction(
                      "waiter",
                      `${table.label} • ${table.zone} requested Waiter assistance`,
                      `Attendant requested for ${table.label}`
                    )
                  }
                  className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-surface-container hover:bg-surface-container-high border border-outline-variant/40 text-on-surface transition-all active:scale-95 shrink-0 shadow-xs"
                >
                  <BellRing className="w-4 h-4 text-primary" />
                  <span className="font-label-md text-label-md">Call Waiter</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleServiceAction(
                      "water",
                      `${table.label} • Still or Sparkling water requested`,
                      "Still or Sparkling water requested"
                    )
                  }
                  className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-surface-container hover:bg-surface-container-high border border-outline-variant/40 text-on-surface transition-all active:scale-95 shrink-0 shadow-xs"
                >
                  <Droplets className="w-4 h-4 text-tertiary" />
                  <span className="font-label-md text-label-md">Table Water</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleServiceAction(
                      "bill",
                      `${table.label} • ${table.zone} requested printed check & terminal`,
                      `Bill prepared for ${table.label}`
                    );
                    setActiveTab("service");
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-surface-container hover:bg-surface-container-high border border-outline-variant/40 text-on-surface transition-all active:scale-95 shrink-0 shadow-xs"
                >
                  <ReceiptText className="w-4 h-4 text-on-surface-variant" />
                  <span className="font-label-md text-label-md">Request Bill</span>
                </button>
              </div>
            </section>

            {/* Live Search & Course Taxonomy */}
            <section className="flex flex-col gap-space-sm w-full">
              <div className="relative w-full">
                <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant" />
                <input
                  id="menu-search-input"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search truffles, wild sea urchin, cellar..."
                  className="w-full h-12 pl-11 pr-11 bg-surface-container-lowest border border-outline-variant/50 rounded-full font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant/60 shadow-sm focus:outline-none focus:border-primary transition-all"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/70">
                  <Mic className="w-4 h-4" />
                </span>
              </div>

              {/* Category Pills Navigation */}
              <div className="flex items-center gap-space-xs overflow-x-auto no-scrollbar py-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId("all")}
                  className={`px-4 py-2 rounded-full font-label-md text-label-md shrink-0 whitespace-nowrap transition-all ${
                    selectedCategoryId === "all"
                      ? "bg-primary text-on-primary shadow-sm"
                      : "bg-surface-container-low border border-outline-variant/40 text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  All Courses ({items.length})
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat._id}
                    type="button"
                    onClick={() => setSelectedCategoryId(cat._id)}
                    className={`px-4 py-2 rounded-full font-label-md text-label-md shrink-0 whitespace-nowrap transition-all ${
                      selectedCategoryId === cat._id
                        ? "bg-primary text-on-primary shadow-sm"
                        : "bg-surface-container-low border border-outline-variant/40 text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              {/* Dietary Filter Sub-bar */}
              {settings?.enableDietaryFilter !== false && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider pr-1 shrink-0">
                    Dietary:
                  </span>
                  {[
                    { key: "vegetarian", label: "Vegetarian" },
                    { key: "gluten-free", label: "Gluten-Free Friendly" },
                    { key: "nut-free", label: "Nut-Free" },
                    { key: "organic", label: "Organic Provenance" },
                  ].map((chip) => {
                    const active = dietaryFilter === chip.key;
                    return (
                      <button
                        key={chip.key}
                        type="button"
                        onClick={() =>
                          setDietaryFilter(active ? null : chip.key)
                        }
                        className={`px-2.5 py-1 rounded-full font-label-sm text-label-sm flex items-center gap-1.5 shrink-0 transition-all border ${
                          active
                            ? "bg-tertiary-container/30 border-tertiary/50 text-tertiary"
                            : "bg-surface-container border-outline-variant/40 text-on-surface-variant hover:text-on-surface"
                        }`}
                      >
                        {active && (
                          <span className="w-1.5 h-1.5 rounded-full bg-tertiary" />
                        )}
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Featured Spotlight: Chef's Selection Signature */}
            {spotlightDish && (
              <section className="w-full flex flex-col gap-space-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    <span className="font-headline-sm text-headline-sm text-on-surface">
                      Chef&apos;s Spotlight
                    </span>
                  </div>
                  <span className="font-label-sm text-label-sm text-primary uppercase tracking-wider font-semibold">
                    Tasting Highlight
                  </span>
                </div>

                <div
                  onClick={() => setSelectedDish(spotlightDish)}
                  className={`w-full bg-surface-container-lowest border border-outline-variant/40 ${cardRounding} overflow-hidden shadow-sm flex flex-col group transition-all cursor-pointer`}
                >
                  <div className="relative w-full h-52 overflow-hidden bg-surface-container">
                    <img
                      src={spotlightDish.imageUrl}
                      alt={spotlightDish.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                    <div className="absolute top-3 left-3 flex gap-1.5 items-center">
                      <span className="px-3 py-1 rounded-full bg-primary text-on-primary font-label-sm text-label-sm uppercase tracking-wider font-bold shadow-md">
                        Signature Dish
                      </span>
                      {spotlightDish.originBadge && (
                        <span className="px-2.5 py-1 rounded-full bg-surface-bright/90 backdrop-blur-md text-on-surface font-label-sm text-label-sm font-semibold">
                          {spotlightDish.originBadge}
                        </span>
                      )}
                    </div>
                    <div className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-surface-bright/90 backdrop-blur-md text-primary font-label-lg text-label-lg font-bold shadow-sm">
                      {restaurant.currencySymbol}
                      {spotlightDish.price.toFixed(2)}
                    </div>
                  </div>
                  <div className="p-space-md flex flex-col gap-space-xs">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-headline-sm text-headline-sm text-on-surface">
                        {spotlightDish.name}
                      </h2>
                    </div>
                    <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                      {spotlightDish.description}
                    </p>
                    <div className="flex items-center justify-between pt-space-xs mt-1 gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded-full font-label-sm text-label-sm font-semibold ${
                            spotlightDish.isVeg
                              ? "bg-tertiary-container/20 text-tertiary"
                              : "bg-primary-fixed text-on-primary-fixed"
                          }`}
                        >
                          {spotlightDish.isVeg ? "Vegetarian" : "Non-Veg"}
                        </span>
                        {settings?.enableSommelierPairings !== false &&
                          spotlightDish.pairingNote && (
                            <span className="font-body-sm text-on-surface-variant/80 italic text-xs">
                              Pairing: {spotlightDish.pairingNote}
                            </span>
                          )}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleQuickAddDish(spotlightDish);
                        }}
                        className="px-4 py-2 rounded-full bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md flex items-center gap-1.5 shadow-sm active:scale-95 transition-all shrink-0"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Course</span>
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Category Feeds */}
            {categories
              .filter(
                (cat) =>
                  selectedCategoryId === "all" || cat._id === selectedCategoryId
              )
              .map((cat) => {
                const catItems = filteredItems.filter(
                  (i) =>
                    i.categoryId === cat._id &&
                    (!spotlightDish || i._id !== spotlightDish._id)
                );
                if (catItems.length === 0) return null;

                return (
                  <section
                    key={cat._id}
                    className="flex flex-col gap-space-sm w-full"
                  >
                    <div className="flex items-baseline justify-between">
                      <div>
                        <h3 className="font-headline-md text-headline-md text-on-surface">
                          {cat.name}
                        </h3>
                        {cat.subtitle && (
                          <p className="font-body-sm text-body-sm text-on-surface-variant">
                            {cat.subtitle}
                          </p>
                        )}
                      </div>
                      <span className="font-label-sm text-label-sm text-on-surface-variant shrink-0">
                        {catItems.length} Selections
                      </span>
                    </div>

                    <div className="flex flex-col gap-space-sm">
                      {catItems.map((dish) => (
                        <article
                          key={dish._id}
                          onClick={() => setSelectedDish(dish)}
                          className={`bg-surface-container-lowest border border-outline-variant/40 ${cardRounding} p-space-sm flex gap-space-sm shadow-sm relative overflow-hidden cursor-pointer hover:shadow-md transition-all ${
                            !dish.isAvailable ? "opacity-60" : ""
                          }`}
                        >
                          <div className="w-28 h-28 rounded-lg overflow-hidden shrink-0 bg-surface-container relative">
                            <img
                              src={dish.imageUrl}
                              alt={dish.name}
                              className="w-full h-full object-cover"
                            />
                            {/* Veg / Non-Veg Indicator */}
                            <span
                              title={dish.isVeg ? "Vegetarian" : "Non-Vegetarian"}
                              className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-surface-bright/95 backdrop-blur-xs font-label-sm text-[10px] font-bold flex items-center gap-1 shadow-xs border border-outline-variant/40"
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  dish.isVeg ? "bg-tertiary" : "bg-primary-container"
                                }`}
                              />
                              <span
                                className={
                                  dish.isVeg ? "text-tertiary" : "text-primary"
                                }
                              >
                                {dish.isVeg ? "V" : "NV"}
                              </span>
                            </span>
                          </div>

                          <div className="flex flex-col justify-between flex-1 min-w-0">
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <h4 className="font-headline-sm text-[17px] leading-snug text-on-surface line-clamp-1">
                                  {dish.name}
                                </h4>
                                <span className="font-label-lg text-label-lg font-bold text-primary shrink-0">
                                  {restaurant.currencySymbol}
                                  {dish.price.toFixed(2)}
                                </span>
                              </div>
                              <p className="font-body-sm text-body-sm text-on-surface-variant line-clamp-2 mt-1">
                                {dish.description}
                              </p>
                            </div>

                            <div className="flex items-center justify-between mt-2">
                              <span
                                className={`font-label-sm text-label-sm font-medium ${
                                  !dish.isAvailable
                                    ? "text-error"
                                    : dish.highlightNote?.includes("Gluten")
                                    ? "text-tertiary"
                                    : dish.highlightNote?.includes("Cellar")
                                    ? "text-primary"
                                    : "text-on-surface-variant/80"
                                }`}
                              >
                                {!dish.isAvailable
                                  ? "Sold Out"
                                  : dish.highlightNote ||
                                    (dish.dietaryTags.includes("gluten-free")
                                      ? "Gluten-Free"
                                      : `${dish.prepTimeMins}m prep`)}
                              </span>
                              <button
                                type="button"
                                disabled={!dish.isAvailable}
                                aria-label={`Add ${dish.name}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleQuickAddDish(dish);
                                }}
                                className="w-8 h-8 rounded-full bg-surface-container border border-outline-variant/40 hover:bg-primary hover:text-on-primary text-primary flex items-center justify-center transition-colors shadow-sm active:scale-95 disabled:opacity-40"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                );
              })}

            {filteredItems.length === 0 && (
              <div className="py-10 text-center bg-surface-container-low rounded-xl p-6">
                <p className="font-headline-sm text-headline-sm text-on-surface">
                  No matching courses found
                </p>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                  Try clearing your dietary filters or search terms.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategoryId("all");
                    setDietaryFilter(null);
                  }}
                  className="mt-3 px-4 py-2 rounded-full bg-primary text-on-primary font-label-md text-label-md"
                >
                  Reset Menu View
                </button>
              </div>
            )}

            {/* Sommelier Wine Note Delight Card */}
            {settings?.enableSommelierPairings !== false && (
              <section
                className={`w-full bg-surface-container-high border border-outline-variant/40 ${cardRounding} p-space-md shadow-sm relative flex flex-col gap-2`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Wine className="w-4 h-4 text-primary" />
                    <span className="font-label-md text-label-md uppercase tracking-wider text-on-surface-variant font-bold">
                      Sommelier Pairing Note
                    </span>
                  </div>
                  <span className="text-xs text-on-surface-variant">
                    {restaurant.sommelierCurator}
                  </span>
                </div>
                <p className="font-headline-sm text-headline-sm text-on-surface italic font-normal">
                  “{restaurant.sommelierQuote}”
                </p>
                <div className="flex items-center justify-between mt-2 pt-2 border-t border-outline-variant/40">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-tertiary" />
                    <span className="font-body-sm text-body-sm text-on-surface">
                      {restaurant.sommelierName}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleServiceAction(
                        "sommelier",
                        `${table.label} • Wine Pairing consultation requested`,
                        `Sommelier requested at ${table.label}`
                      )
                    }
                    className="font-label-md text-label-md text-primary font-semibold flex items-center gap-0.5"
                  >
                    Request Pairing <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </section>
            )}

            {/* Immediate Table Care Card */}
            <section
              className={`w-full bg-surface-container-lowest border border-outline-variant/40 ${cardRounding} p-space-md shadow-sm flex items-center justify-between gap-3`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary-fixed flex items-center justify-center text-on-primary-fixed shrink-0">
                  <Headset className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-label-lg text-label-lg text-on-surface font-semibold">
                    Immediate Table Care
                  </p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Tap to notify your indoor host in real-time
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleServiceAction(
                    "waiter",
                    `${table.label} • Immediate Table Care requested`,
                    `Staff dispatched to ${table.label}`
                  )
                }
                className="px-3.5 py-2 rounded-full bg-surface-container hover:bg-surface-container-high border border-outline-variant/40 text-on-surface font-label-md text-label-md transition-all active:scale-95 shrink-0"
              >
                Notify
              </button>
            </section>
          </>
        )}

        {/* TAB 2: KITCHEN LIVE (Order Confirmation, Real-Time Prep & Order History) */}
        {activeTab === "kitchen-live" && (
          <section className="flex flex-col gap-space-md">
            <div className="flex items-baseline justify-between">
              <div>
                <span className="font-label-sm text-label-sm uppercase tracking-widest text-primary">
                  Real-Time Kitchen Telemetry
                </span>
                <h1 className="font-headline-md text-headline-md text-on-surface">
                  {table.label} Orders &amp; History
                </h1>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-surface-container text-xs font-semibold text-on-surface-variant">
                {orders.length} Orders
              </span>
            </div>

            {orders.length === 0 ? (
              <div className="bg-surface-container-lowest border border-outline-variant/40 rounded-xl p-8 text-center flex flex-col items-center gap-3">
                <Clock className="w-8 h-8 text-primary" />
                <p className="font-headline-sm text-headline-sm text-on-surface">
                  No orders fired yet for {table.label}
                </p>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Browse the menu and add courses to begin your tasting service.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab("menu")}
                  className="px-5 py-2.5 rounded-full bg-primary text-on-primary font-label-md text-label-md"
                >
                  Explore Menu
                </button>
              </div>
            ) : (
              orders.map((order) => {
                const activeIdx = STATUS_STEPS.findIndex(
                  (s) => s.key === order.status
                );
                const isRejected =
                  order.status === "rejected" || order.status === "cancelled";

                return (
                  <article
                    key={order._id}
                    className="bg-surface-container-lowest border border-outline-variant/40 rounded-2xl p-space-md shadow-sm flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-headline-sm text-headline-sm text-on-surface">
                            {order.orderNumber}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                              isRejected
                                ? "bg-error-container text-on-error-container"
                                : order.status === "ready" ||
                                  order.status === "served" ||
                                  order.status === "completed"
                                ? "bg-tertiary-container text-on-tertiary-container"
                                : "bg-primary-fixed text-on-primary-fixed"
                            }`}
                          >
                            {order.status.replace("_", " ")}
                          </span>
                        </div>
                        <p className="text-xs text-on-surface-variant mt-0.5">
                          Placed{" "}
                          {new Date(order.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}{" "}
                          • Est. {order.estimatedPrepMins} mins
                        </p>
                      </div>
                      <span className="font-label-lg text-label-lg font-bold text-primary">
                        {restaurant.currencySymbol}
                        {order.totalAmount.toFixed(2)}
                      </span>
                    </div>

                    {isRejected ? (
                      <div className="p-3 rounded-xl bg-error-container/60 text-on-error-container text-xs">
                        Order declined: {order.rejectionReason || "Host requested modification"}
                      </div>
                    ) : (
                      <div className="grid grid-cols-5 gap-1 pt-1">
                        {STATUS_STEPS.map((step, idx) => {
                          const completed =
                            order.status === "completed" || idx <= activeIdx;
                          return (
                            <div
                              key={step.key}
                              className="flex flex-col items-center gap-1 text-center"
                            >
                              <div
                                className={`h-1.5 w-full rounded-full transition-all ${
                                  completed
                                    ? "bg-tertiary"
                                    : "bg-surface-container-high"
                                }`}
                              />
                              <span
                                className={`text-[10px] leading-tight ${
                                  completed
                                    ? "text-on-surface font-semibold"
                                    : "text-on-surface-variant/70"
                                }`}
                              >
                                {step.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Line Items & Per-Dish Prep */}
                    <div className="border-t border-outline-variant/40 pt-2.5 flex flex-col gap-2">
                      {order.items.map((line, idx) => (
                        <div
                          key={`${order._id}-${idx}`}
                          className="flex items-start justify-between gap-2 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-on-surface">
                              {line.quantity}x {line.name}
                            </p>
                            {line.selectedCustomizations.length > 0 && (
                              <p className="text-xs text-on-surface-variant">
                                {line.selectedCustomizations
                                  .map((c) => c.optionLabel)
                                  .join(" • ")}
                              </p>
                            )}
                            {line.specialInstructions && (
                              <p className="text-xs text-primary">
                                Note: {line.specialInstructions}
                              </p>
                            )}
                          </div>
                          <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded bg-surface-container text-on-surface-variant shrink-0">
                            {line.itemStatus}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-outline-variant/40 text-xs text-on-surface-variant">
                      <span>
                        Payment:{" "}
                        <strong className="uppercase text-on-surface">
                          {order.paymentStatus.replace("_", " ")}
                        </strong>
                      </span>
                      {order.assignedChef && <span>{order.assignedChef}</span>}
                    </div>
                  </article>
                );
              })
            )}
          </section>
        )}

        {/* TAB 3: CELLAR RESERVE */}
        {activeTab === "cellar" && (
          <section className="flex flex-col gap-space-md">
            <div>
              <span className="font-label-sm text-label-sm uppercase tracking-widest text-primary">
                Organic &amp; Biodynamic Selection
              </span>
              <h1 className="font-headline-md text-headline-md text-on-surface">
                The Cellar &amp; Pairings
              </h1>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                {restaurant.sommelierQuote}
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                handleServiceAction(
                  "sommelier",
                  `${table.label} • Patron requested Master Sommelier at table`,
                  `Sommelier notified for ${table.label}`
                )
              }
              className="w-full py-3 px-4 rounded-xl bg-surface-container-high border border-outline-variant/50 flex items-center justify-between text-on-surface"
            >
              <span className="flex items-center gap-2 font-label-md text-label-md">
                <Wine className="w-4 h-4 text-primary" />
                Summon Sommelier to {table.label}
              </span>
              <ChevronRight className="w-4 h-4 text-primary" />
            </button>

            <div className="flex flex-col gap-3">
              {cellarItems.map((wine) => (
                <article
                  key={wine._id}
                  onClick={() => setSelectedDish(wine)}
                  className="bg-surface-container-lowest border border-outline-variant/40 rounded-xl p-3 flex gap-3 shadow-sm cursor-pointer"
                >
                  <img
                    src={wine.imageUrl}
                    alt={wine.name}
                    className="w-20 h-20 rounded-lg object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-headline-sm text-[17px] text-on-surface truncate">
                          {wine.name}
                        </h4>
                        <span className="font-label-lg text-label-lg font-bold text-primary shrink-0">
                          {restaurant.currencySymbol}
                          {wine.price.toFixed(2)}
                        </span>
                      </div>
                      <p className="text-xs text-on-surface-variant line-clamp-2 mt-0.5">
                        {wine.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-[11px] text-tertiary font-semibold">
                        {wine.originBadge || "Cellar Reserve"}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleQuickAddDish(wine);
                        }}
                        className="px-3 py-1 rounded-full bg-surface-container text-primary text-xs font-semibold hover:bg-primary hover:text-on-primary transition-colors"
                      >
                        + Add Bottle
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* TAB 4: TABLE SERVICE & FINAL BILL */}
        {activeTab === "service" && (
          <section className="flex flex-col gap-space-md">
            <div>
              <span className="font-label-sm text-label-sm uppercase tracking-widest text-primary">
                Hospitality Concierge
              </span>
              <h1 className="font-headline-md text-headline-md text-on-surface">
                Table Service &amp; Final Check
              </h1>
            </div>

            {/* Quick Service Grid */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() =>
                  handleServiceAction(
                    "waiter",
                    `${table.label} • Attendant requested`,
                    `Waiter dispatched to ${table.label}`
                  )
                }
                className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 flex flex-col items-start gap-2 shadow-xs hover:border-primary/50"
              >
                <BellRing className="w-5 h-5 text-primary" />
                <span className="font-label-md text-label-md text-on-surface">
                  Call Waiter
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleServiceAction(
                    "water",
                    `${table.label} • Mineral water refill requested`,
                    "Water service requested"
                  )
                }
                className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 flex flex-col items-start gap-2 shadow-xs hover:border-tertiary/50"
              >
                <Droplets className="w-5 h-5 text-tertiary" />
                <span className="font-label-md text-label-md text-on-surface">
                  Table Water
                </span>
              </button>
            </div>

            {/* Guest Wi-Fi Card */}
            {settings?.includeWifiPasscode && (
              <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/40 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Wifi className="w-5 h-5 text-primary" />
                  <div>
                    <p className="font-label-md text-label-md text-on-surface">
                      Salon Wi-Fi: {settings.wifiSsid}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      Passcode: <span className="font-mono font-semibold">{settings.wifiPasscode}</span>
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Active Table Bill & Checkout */}
            <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/50 shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  {table.label} Open Check
                </h2>
                <span className="text-xs font-semibold text-on-surface-variant">
                  {unpaidOrders.length} open ticket(s)
                </span>
              </div>

              {unpaidOrders.length === 0 ? (
                <div className="py-4 text-sm text-on-surface-variant">
                  {lastReceipt ? (
                    <div className="p-3 rounded-xl bg-tertiary-container/20 text-tertiary flex flex-col gap-1">
                      <span className="font-bold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        Check Settled ({lastReceipt.transactionRef})
                      </span>
                      <span>
                        Paid {restaurant.currencySymbol}
                        {lastReceipt.totalAmount.toFixed(2)} via{" "}
                        {lastReceipt.method.replace("_", " ")}
                      </span>
                    </div>
                  ) : (
                    "No unpaid orders on this table."
                  )}
                </div>
              ) : (
                <>
                  <div className="flex flex-col gap-1.5 text-sm border-b border-outline-variant/40 pb-3">
                    {unpaidOrders.map((o) => (
                      <div key={o._id} className="flex justify-between">
                        <span className="text-on-surface-variant">
                          {o.orderNumber} ({o.items.length} items)
                        </span>
                        <span className="font-medium">
                          {restaurant.currencySymbol}
                          {o.subtotal.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {settings?.enableGratuity !== false && (
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-semibold text-on-surface-variant">
                        Select Gratuity
                      </span>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[0, 10, 15, 20].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setBillTipPercent(pct)}
                            className={`py-1.5 rounded-lg text-xs font-semibold ${
                              billTipPercent === pct
                                ? "bg-primary text-on-primary"
                                : "bg-surface-container text-on-surface-variant"
                            }`}
                          >
                            {pct === 0 ? "0%" : `${pct}%`}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {settings?.enableSplitBill && (
                    <div className="flex items-center justify-between text-xs bg-surface-container-low p-2.5 rounded-xl">
                      <span className="font-semibold text-on-surface">
                        Split Check Equally
                      </span>
                      <div className="flex items-center gap-2">
                        {[1, 2, 3, 4].map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => setSplitCount(cnt)}
                            className={`px-2.5 py-1 rounded-md font-bold ${
                              splitCount === cnt
                                ? "bg-primary text-on-primary"
                                : "bg-surface-container text-on-surface-variant"
                            }`}
                          >
                            {cnt}x
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col gap-1 text-sm pt-1">
                    <div className="flex justify-between text-on-surface-variant">
                      <span>Subtotal</span>
                      <span>
                        {restaurant.currencySymbol}
                        {unpaidSubtotal.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between text-on-surface-variant">
                      <span>Tax</span>
                      <span>
                        {restaurant.currencySymbol}
                        {unpaidTax.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between text-on-surface-variant">
                      <span>Gratuity</span>
                      <span>
                        {restaurant.currencySymbol}
                        {unpaidTip.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between font-bold text-base text-on-surface pt-1.5 border-t border-outline-variant/40">
                      <span>Total Due</span>
                      <span className="text-primary">
                        {restaurant.currencySymbol}
                        {unpaidTotal.toFixed(2)}
                      </span>
                    </div>
                    {splitCount > 1 && (
                      <div className="flex justify-between text-xs text-tertiary font-semibold">
                        <span>Per Guest ({splitCount} ways)</span>
                        <span>
                          {restaurant.currencySymbol}
                          {(unpaidTotal / splitCount).toFixed(2)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleServiceAction(
                          "bill",
                          `${table.label} • Requested printed check & card terminal`,
                          `Host notified to bring terminal to ${table.label}`
                        )
                      }
                      className="w-full py-2.5 rounded-xl bg-surface-container-high text-on-surface font-label-md text-label-md font-semibold flex items-center justify-center gap-2"
                    >
                      <ReceiptText className="w-4 h-4 text-primary" />
                      Request Printed Bill &amp; Terminal
                    </button>
                    <button
                      type="button"
                      disabled={payingBill}
                      onClick={() => handleSettleBill()}
                      className="w-full py-3 rounded-full bg-primary-container hover:bg-primary text-on-primary font-label-lg text-label-lg font-semibold flex items-center justify-center gap-2 shadow-md cursor-pointer"
                    >
                      <CreditCard className="w-4 h-4" />
                      {payingBill
                        ? "Opening Secure Checkout..."
                        : `Pay Online with Razorpay / UPI / Card (${restaurant.currencySymbol}${
                            splitCount > 1
                              ? (unpaidTotal / splitCount).toFixed(2) + " each"
                              : unpaidTotal.toFixed(2)
                          })`}
                    </button>
                  </div>
                </>
              )}
            </div>

            {serviceRequests.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                  Active Host Requests
                </span>
                {serviceRequests.map((sr) => (
                  <div
                    key={sr._id}
                    className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/40 flex items-center justify-between text-xs"
                  >
                    <span className="text-on-surface font-medium">{sr.note}</span>
                    <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed font-semibold uppercase">
                      {sr.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Fixed Bottom Navigation & Floating Order Review Pill (Exact Stitch Layout) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 pb-safe bg-surface/90 backdrop-blur-xl border-t border-outline-variant/40 shadow-[0_-4px_24px_rgba(29,27,21,0.06)] px-margin pt-space-xs">
        <div className="max-w-md mx-auto flex flex-col gap-space-xs mb-space-xs">
          {cartCount > 0 && (
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="w-full h-14 bg-primary-container hover:bg-primary text-on-primary rounded-full px-space-md flex items-center justify-between shadow-[0_12px_32px_-4px_rgba(160,52,0,0.35)] transition-all active:scale-[0.99]"
            >
              <div className="flex items-center gap-space-sm">
                <span className="w-7 h-7 rounded-full bg-on-primary/20 flex items-center justify-center font-label-md text-label-md font-bold">
                  {cartCount}
                </span>
                <span className="font-label-lg text-label-lg tracking-wide">
                  Order Review
                </span>
              </div>
              <div className="flex items-center gap-space-xs">
                <span className="font-label-lg text-label-lg font-semibold">
                  {restaurant.currencySymbol}
                  {cartTotal.toFixed(2)}
                </span>
                <ArrowRight className="w-5 h-5" />
              </div>
            </button>
          )}

          <div className="flex items-center justify-around h-12">
            {[
              { id: "menu" as const, label: "Menu", icon: UtensilsCrossed },
              {
                id: "kitchen-live" as const,
                label: "Kitchen Live",
                icon: Clock,
                badge: activeOrdersCount,
              },
              { id: "cellar" as const, label: "Cellar", icon: Wine },
              { id: "service" as const, label: "Service", icon: BellRing },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-center gap-1.5 h-11 px-3 rounded-full transition-colors relative ${
                    isActive
                      ? "text-primary font-semibold"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="font-label-md text-label-md">{tab.label}</span>
                  {tab.badge && tab.badge > 0 ? (
                    <span className="px-1.5 py-0.2 rounded-full bg-primary text-on-primary text-[10px] font-bold">
                      {tab.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Modals / Slide-Up Sheets */}
      <DishDetailSheet
        dish={selectedDish}
        currencySymbol={restaurant.currencySymbol}
        settings={settings}
        onClose={() => setSelectedDish(null)}
        onAddToCart={handleAddToCart}
      />

      <CartSheet
        open={cartOpen}
        items={cart}
        restaurant={restaurant}
        table={table}
        settings={settings}
        submitting={submittingOrder}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onSubmitOrder={handleSubmitOrder}
      />
    </div>
  );
}
