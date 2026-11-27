import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface ICustomizationOption {
  id: string;
  label: string;
  priceDelta: number;
}

export interface ICustomizationGroup {
  id: string;
  name: string;
  required: boolean;
  multiSelect: boolean;
  options: ICustomizationOption[];
}

export type KitchenStation = "hot" | "cold" | "pasta" | "grill" | "bar" | "pastry";

export interface IMenuItem extends Document {
  restaurantId: Types.ObjectId;
  categoryId: Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  price: number;
  imageUrl: string;
  originBadge?: string;
  isVeg: boolean;
  dietaryTags: string[];
  badges: string[];
  highlightNote?: string;
  pairingNote?: string;
  pairingPrice?: number;
  isSpotlight: boolean;
  isAvailable: boolean;
  prepTimeMins: number;
  station: KitchenStation;
  customizations: ICustomizationGroup[];
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const CustomizationOptionSchema = new Schema<ICustomizationOption>(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    priceDelta: { type: Number, default: 0 },
  },
  { _id: false }
);

const CustomizationGroupSchema = new Schema<ICustomizationGroup>(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    required: { type: Boolean, default: false },
    multiSelect: { type: Boolean, default: false },
    options: { type: [CustomizationOptionSchema], default: [] },
  },
  { _id: false }
);

const MenuItemSchema = new Schema<IMenuItem>(
  {
    restaurantId: {
      type: Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      index: true,
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "MenuCategory",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    imageUrl: { type: String, required: true },
    originBadge: { type: String },
    isVeg: { type: Boolean, default: false },
    dietaryTags: { type: [String], default: [] },
    badges: { type: [String], default: [] },
    highlightNote: { type: String },
    pairingNote: { type: String },
    pairingPrice: { type: Number, min: 0 },
    isSpotlight: { type: Boolean, default: false },
    isAvailable: { type: Boolean, default: true },
    prepTimeMins: { type: Number, default: 14, min: 1 },
    station: {
      type: String,
      enum: ["hot", "cold", "pasta", "grill", "bar", "pastry"],
      default: "hot",
    },
    customizations: { type: [CustomizationGroupSchema], default: [] },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

MenuItemSchema.index({ restaurantId: 1, categoryId: 1, sortOrder: 1 });
MenuItemSchema.index({ restaurantId: 1, slug: 1 }, { unique: true });

export const MenuItem: Model<IMenuItem> =
  mongoose.models.MenuItem || mongoose.model<IMenuItem>("MenuItem", MenuItemSchema);
