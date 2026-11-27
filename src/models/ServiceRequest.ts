import mongoose, { Schema, Document, Model, Types } from "mongoose";

export type ServiceRequestType =
  | "waiter"
  | "water"
  | "bill"
  | "sommelier"
  | "turnover_clean";

export interface IServiceRequest extends Document {
  restaurantId: Types.ObjectId;
  tableId: Types.ObjectId;
  tableNumber: string;
  tableZone: string;
  guestSessionId?: string;
  type: ServiceRequestType;
  note: string;
  status: "active" | "acknowledged" | "resolved";
  acknowledgedBy?: string;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ServiceRequestSchema = new Schema<IServiceRequest>(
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
    tableZone: { type: String, required: true },
    guestSessionId: { type: String },
    type: {
      type: String,
      enum: ["waiter", "water", "bill", "sommelier", "turnover_clean"],
      required: true,
    },
    note: { type: String, required: true },
    status: {
      type: String,
      enum: ["active", "acknowledged", "resolved"],
      default: "active",
      index: true,
    },
    acknowledgedBy: { type: String },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

ServiceRequestSchema.index({ restaurantId: 1, status: 1, createdAt: -1 });

export const ServiceRequest: Model<IServiceRequest> =
  mongoose.models.ServiceRequest ||
  mongoose.model<IServiceRequest>("ServiceRequest", ServiceRequestSchema);
