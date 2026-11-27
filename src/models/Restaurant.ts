import mongoose, { Schema, Document, Model, Types } from "mongoose";

export type TenantStatus = "active" | "trial" | "suspended" | "inactive" | "pending_activation";
export type SubscriptionTier = string;

export interface IRestaurant extends Document {
  name: string;
  slug: string;
  tenantId: string;
  subtitle: string;
  branchCode: string;
  monogram: string;
  logoUrl?: string;
  cuisineType: string;
  address: string;
  phone: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  status: TenantStatus;
  subscriptionPlan: SubscriptionTier;
  mrr: number;
  tableCount: number;
  onboardingCompleted: boolean;
  onboardingStep: number;
  planId?: Types.ObjectId;
  coverImageUrl?: string;
  isPublished: boolean;
  currency: string;
  currencySymbol: string;
  taxRate: number;
  serviceChargeRate: number;
  isOpen: boolean;
  activeServiceSession: string;
  sommelierQuote: string;
  sommelierCurator: string;
  sommelierName: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string;
  createdAt: Date;
  updatedAt: Date;
}

const RestaurantSchema = new Schema<IRestaurant>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    tenantId: { type: String, required: true, unique: true, uppercase: true, trim: true },
    subtitle: { type: String, default: "Contemporary Dining & Bar" },
    branchCode: { type: String, default: "#DP-8801" },
    monogram: { type: String, default: "DP", maxlength: 4 },
    logoUrl: { type: String },
    cuisineType: { type: String, default: "Bistro & Modern Grill" },
    address: { type: String, default: "Downtown Hospitality District" },
    phone: { type: String, default: "+1 (555) 234-5678" },
    ownerName: { type: String, default: "Restaurant Owner" },
    ownerEmail: { type: String, default: "owner@dineplus.app" },
    ownerPhone: { type: String, default: "+1 (555) 000-0000" },
    status: {
      type: String,
      enum: ["active", "trial", "suspended", "inactive", "pending_activation"],
      default: "active",
      index: true,
    },
    subscriptionPlan: { type: String, default: "starter", lowercase: true, trim: true },
    mrr: { type: Number, default: 199 },
    tableCount: { type: Number, default: 24 },
    onboardingCompleted: { type: Boolean, default: false },
    onboardingStep: { type: Number, default: 1 },
    planId: { type: Schema.Types.ObjectId, ref: "Plan", index: true },
    coverImageUrl: { type: String },
    isPublished: { type: Boolean, default: false },
    currency: { type: String, default: "USD" },
    currencySymbol: { type: String, default: "$" },
    taxRate: { type: Number, default: 0.085, min: 0, max: 0.5 },
    serviceChargeRate: { type: Number, default: 0.05, min: 0, max: 0.3 },
    isOpen: { type: Boolean, default: true },
    activeServiceSession: { type: String, default: "Dinner Service" },
    sommelierQuote: {
      type: String,
      default: "Allow our kitchen to orchestrate course-by-course pairings tailored to your palate.",
    },
    sommelierCurator: { type: String, default: "Curated by Chef & Sommelier" },
    sommelierName: { type: String, default: "Floor Concierge" },
    heroTitle: { type: String, default: "Artisanal Dining & Bar" },
    heroSubtitle: { type: String, default: "Crafted for Exceptional Taste" },
    heroImageUrl: {
      type: String,
      default: "/images/stitch/autumn-degustation-hero.jpg",
    },
  },
  { timestamps: true }
);

RestaurantSchema.index({ status: 1, subscriptionPlan: 1 });

export const Restaurant: Model<IRestaurant> =
  mongoose.models.Restaurant ||
  mongoose.model<IRestaurant>("Restaurant", RestaurantSchema);
