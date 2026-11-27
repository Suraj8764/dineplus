import { Schema } from "mongoose";
import { defineModel, timestamps, type Timestamps } from "./_define";

export interface PlanLimits {
  /** null means unlimited. */
  tables: number | null;
  staff: number | null;
  aiScanPages: number | null;
  branches: number | null;
}

export interface IPlan extends Timestamps {
  key: string;
  name: string;
  pricePaise: number;
  billingCycle: "monthly" | "yearly";
  limits: PlanLimits;
  features: string[];
  isCustomPricing: boolean;
  isActive: boolean;
  sortOrder: number;
}

const limit = { type: Number, default: null, min: 0 };

const PlanSchema = new Schema<IPlan>(
  {
    key: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    pricePaise: { type: Number, required: true, min: 0, validate: Number.isInteger },
    billingCycle: { type: String, enum: ["monthly", "yearly"], default: "monthly" },
    limits: {
      tables: limit,
      staff: limit,
      aiScanPages: limit,
      branches: limit,
    },
    features: { type: [String], default: [] },
    isCustomPricing: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  timestamps
);

PlanSchema.index({ isActive: 1, sortOrder: 1 });

export const Plan = defineModel<IPlan>("Plan", PlanSchema);

/** Seed defaults only; price and limits are edited from the Super Admin UI. */
export const DEFAULT_PLANS: Omit<IPlan, keyof Timestamps>[] = [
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
