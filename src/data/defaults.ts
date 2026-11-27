import type { NewPlan } from "./schema";

/** Seed defaults only; price and limits are edited from the Super Admin UI and never overwritten. */
export const DEFAULT_PLANS: NewPlan[] = [
  {
    key: "starter",
    name: "Starter",
    pricePaise: 49900,
    billingCycle: "monthly",
    limits: { tables: 10, staff: 5, aiScanPages: 5, branches: 1 },
    features: [],
    isCustomPricing: false,
    isActive: true,
    sortOrder: 1,
  },
  {
    key: "professional",
    name: "Professional",
    pricePaise: 99900,
    billingCycle: "monthly",
    limits: { tables: 30, staff: 15, aiScanPages: 25, branches: 1 },
    features: [],
    isCustomPricing: false,
    isActive: true,
    sortOrder: 2,
  },
  {
    key: "business",
    name: "Business",
    pricePaise: 199900,
    billingCycle: "monthly",
    limits: { tables: 100, staff: 50, aiScanPages: 100, branches: 5 },
    features: [],
    isCustomPricing: false,
    isActive: true,
    sortOrder: 3,
  },
  {
    key: "enterprise",
    name: "Enterprise",
    pricePaise: 0,
    billingCycle: "monthly",
    limits: { tables: null, staff: null, aiScanPages: null, branches: null },
    features: [],
    isCustomPricing: true,
    isActive: true,
    sortOrder: 4,
  },
];
