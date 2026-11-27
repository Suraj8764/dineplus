import { Schema } from "mongoose";
import { defineModel, tenantField, timestamps, type ObjectId, type Timestamps } from "./_define";

export interface IBranch extends Timestamps {
  restaurantId: ObjectId;
  name: string;
  code: string;
  address: string;
  isActive: boolean;
}

const BranchSchema = new Schema<IBranch>(
  {
    ...tenantField,
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    address: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
  },
  timestamps
);

BranchSchema.index({ restaurantId: 1, code: 1 }, { unique: true });

export const Branch = defineModel<IBranch>("Branch", BranchSchema);
