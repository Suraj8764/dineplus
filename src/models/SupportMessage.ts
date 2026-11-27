import { Schema, Document, Model, Types } from "mongoose";
import { defineModel, tenantField, timestamps } from "./_define";

export type SupportSenderSide = "restaurant" | "super_admin";

export interface ISupportMessage extends Document {
  restaurantId: Types.ObjectId;
  senderId: Types.ObjectId;
  senderName: string;
  senderRole: string;
  senderSide: SupportSenderSide;
  message: string;
  readBySuperAdmin: boolean;
  readByAdmin: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const SupportMessageSchema = new Schema<ISupportMessage>(
  {
    ...tenantField,
    senderId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    senderName: { type: String, required: true, trim: true },
    senderRole: { type: String, required: true },
    senderSide: { type: String, enum: ["restaurant", "super_admin"], required: true },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    readBySuperAdmin: { type: Boolean, default: false },
    readByAdmin: { type: Boolean, default: false },
  },
  timestamps
);

SupportMessageSchema.index({ restaurantId: 1, createdAt: 1 });
SupportMessageSchema.index({ senderSide: 1, readBySuperAdmin: 1 });

export const SupportMessage: Model<ISupportMessage> = defineModel(
  "SupportMessage",
  SupportMessageSchema
);
