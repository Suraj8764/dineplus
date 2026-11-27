import { Schema } from "mongoose";
import { defineModel, tenantField, type ObjectId } from "./_define";

export interface INotification {
  restaurantId: ObjectId;
  /** Null targets every user holding one of targetRoles. */
  userId?: ObjectId;
  targetRoles: string[];
  type: "order_new" | "order_ready" | "service_request" | "payment" | "system";
  title: string;
  body: string;
  data?: Record<string, unknown>;
  readAt?: Date;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    ...tenantField,
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    targetRoles: { type: [String], default: [] },
    type: {
      type: String,
      enum: ["order_new", "order_ready", "service_request", "payment", "system"],
      required: true,
    },
    title: { type: String, required: true },
    body: { type: String, default: "" },
    data: { type: Schema.Types.Mixed },
    readAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

NotificationSchema.index({ restaurantId: 1, createdAt: -1 });
NotificationSchema.index({ restaurantId: 1, userId: 1, readAt: 1 });

export const Notification = defineModel<INotification>("Notification", NotificationSchema);
