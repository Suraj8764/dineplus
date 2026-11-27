import { Schema } from "mongoose";
import { defineModel, tenantField, timestamps, type ObjectId, type Timestamps } from "./_define";

export interface IMenuVariant extends Timestamps {
  restaurantId: ObjectId;
  itemId: ObjectId;
  label: string;
  pricePaise: number;
  isDefault: boolean;
  isAvailable: boolean;
  sortOrder: number;
}

const MenuVariantSchema = new Schema<IMenuVariant>(
  {
    ...tenantField,
    itemId: { type: Schema.Types.ObjectId, ref: "MenuItem", required: true },
    label: { type: String, required: true, trim: true, maxlength: 40 },
    pricePaise: { type: Number, required: true, min: 0, validate: Number.isInteger },
    isDefault: { type: Boolean, default: false },
    isAvailable: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  timestamps
);

MenuVariantSchema.index({ restaurantId: 1, itemId: 1, sortOrder: 1 });

export const MenuVariant = defineModel<IMenuVariant>("MenuVariant", MenuVariantSchema);
