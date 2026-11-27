import { Schema } from "mongoose";
import { defineModel, tenantField, timestamps, type ObjectId, type Timestamps } from "./_define";

export interface ICustomizationOptionV2 {
  id: string;
  label: string;
  priceDeltaPaise: number;
  isAvailable: boolean;
}

/** Reusable group (spice level, add-ons, choices); menu items reference groups by id. */
export interface ICustomizationGroupDoc extends Timestamps {
  restaurantId: ObjectId;
  name: string;
  required: boolean;
  minSelect: number;
  maxSelect: number;
  options: ICustomizationOptionV2[];
  sortOrder: number;
}

const OptionSchema = new Schema<ICustomizationOptionV2>(
  {
    id: { type: String, required: true },
    label: { type: String, required: true, trim: true, maxlength: 80 },
    priceDeltaPaise: { type: Number, default: 0, min: 0, validate: Number.isInteger },
    isAvailable: { type: Boolean, default: true },
  },
  { _id: false }
);

const CustomizationGroupSchema = new Schema<ICustomizationGroupDoc>(
  {
    ...tenantField,
    name: { type: String, required: true, trim: true, maxlength: 60 },
    required: { type: Boolean, default: false },
    minSelect: { type: Number, default: 0, min: 0 },
    maxSelect: { type: Number, default: 1, min: 1 },
    options: { type: [OptionSchema], default: [] },
    sortOrder: { type: Number, default: 0 },
  },
  timestamps
);

CustomizationGroupSchema.index({ restaurantId: 1, sortOrder: 1 });

export const CustomizationGroup = defineModel<ICustomizationGroupDoc>(
  "CustomizationGroup",
  CustomizationGroupSchema
);
