import mongoose, { Schema, Document, Model, Types } from "mongoose";

export type PaymentMethod =
  | "card_terminal"
  | "apple_pay"
  | "google_pay"
  | "upi"
  | "cash"
  | "split";

export interface IPayment extends Document {
  restaurantId: Types.ObjectId;
  tableId: Types.ObjectId;
  tableNumber: string;
  orderIds: Types.ObjectId[];
  subtotal: number;
  taxAmount: number;
  tipAmount: number;
  totalAmount: number;
  method: PaymentMethod;
  status: "pending" | "completed" | "refunded";
  splitCount: number;
  transactionRef: string;
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    restaurantId: {
      type: Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      index: true,
    },
    tableId: {
      type: Schema.Types.ObjectId,
      ref: "Table",
      required: true,
      index: true,
    },
    tableNumber: { type: String, required: true },
    orderIds: [{ type: Schema.Types.ObjectId, ref: "Order", required: true }],
    subtotal: { type: Number, required: true, min: 0 },
    taxAmount: { type: Number, required: true, min: 0 },
    tipAmount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    method: {
      type: String,
      enum: ["card_terminal", "apple_pay", "google_pay", "upi", "cash", "split"],
      default: "card_terminal",
    },
    status: {
      type: String,
      enum: ["pending", "completed", "refunded"],
      default: "pending",
    },
    splitCount: { type: Number, default: 1, min: 1 },
    transactionRef: { type: String, required: true },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

PaymentSchema.index({ restaurantId: 1, createdAt: -1 });

export const Payment: Model<IPayment> =
  mongoose.models.Payment || mongoose.model<IPayment>("Payment", PaymentSchema);
