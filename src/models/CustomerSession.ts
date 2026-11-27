import { Schema } from "mongoose";
import { defineModel, tenantField, type ObjectId } from "./_define";

export interface ICustomerSession {
  restaurantId: ObjectId;
  tableId: ObjectId;
  qrCodeId: ObjectId;
  /** Random id embedded in the signed cookie; lets a session be revoked server-side. */
  sessionId: string;
  expiresAt: Date;
  revokedAt?: Date;
  createdAt: Date;
}

const CustomerSessionSchema = new Schema<ICustomerSession>(
  {
    ...tenantField,
    tableId: { type: Schema.Types.ObjectId, ref: "Table", required: true },
    qrCodeId: { type: Schema.Types.ObjectId, ref: "QRCode", required: true },
    sessionId: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

CustomerSessionSchema.index({ restaurantId: 1, tableId: 1, expiresAt: -1 });
CustomerSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const CustomerSession = defineModel<ICustomerSession>("CustomerSession", CustomerSessionSchema);
