import mongoose, { Schema, Document, Model, Types } from "mongoose";

export type TableStatus =
  | "available"
  | "occupied"
  | "order_new"
  | "preparing"
  | "ready"
  | "call_waiter"
  | "bill_requested"
  | "dirty";

export interface ITable extends Document {
  restaurantId: Types.ObjectId;
  tableNumber: string;
  label: string;
  zone: string;
  capacity: number;
  status: TableStatus;
  qrToken: string;
  isActive: boolean;
  currentGuestCount: number;
  lastActiveAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const TableSchema = new Schema<ITable>(
  {
    restaurantId: {
      type: Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      index: true,
    },
    tableNumber: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    zone: { type: String, required: true, default: "Indoor Salon" },
    capacity: { type: Number, required: true, default: 4, min: 1, max: 24 },
    status: {
      type: String,
      enum: [
        "available",
        "occupied",
        "order_new",
        "preparing",
        "ready",
        "call_waiter",
        "bill_requested",
        "dirty",
      ],
      default: "available",
    },
    qrToken: { type: String, required: true, unique: true, index: true },
    isActive: { type: Boolean, default: true },
    currentGuestCount: { type: Number, default: 0 },
    lastActiveAt: { type: Date },
  },
  { timestamps: true }
);

TableSchema.index({ restaurantId: 1, tableNumber: 1 }, { unique: true });

export const Table: Model<ITable> =
  mongoose.models.Table || mongoose.model<ITable>("Table", TableSchema);
