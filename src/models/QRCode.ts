import { Schema } from "mongoose";
import { defineModel, tenantField, timestamps, type ObjectId, type Timestamps } from "./_define";

export interface IQRCode extends Timestamps {
  restaurantId: ObjectId;
  tableId: ObjectId;
  /** Unguessable URL-safe token used in /r/{slug}/t/{code}; independent of menu or price data. */
  code: string;
  version: number;
  active: boolean;
  deactivatedAt?: Date;
}

const QRCodeSchema = new Schema<IQRCode>(
  {
    ...tenantField,
    tableId: { type: Schema.Types.ObjectId, ref: "Table", required: true },
    code: { type: String, required: true, unique: true },
    version: { type: Number, default: 1, min: 1 },
    active: { type: Boolean, default: true },
    deactivatedAt: { type: Date },
  },
  timestamps
);

QRCodeSchema.index({ restaurantId: 1, tableId: 1, active: 1 });
// A table can have only one live code; regenerating deactivates the previous one.
QRCodeSchema.index({ tableId: 1 }, { unique: true, partialFilterExpression: { active: true } });

export const QRCode = defineModel<IQRCode>("QRCode", QRCodeSchema);
