import { Schema } from "mongoose";
import { defineModel, timestamps, type ObjectId, type Timestamps } from "./_define";

export type SubscriptionStatus = "trialing" | "active" | "past_due" | "expired" | "cancelled";

export interface ISubscriptionPayment {
  amountPaise: number;
  method: "razorpay" | "bank_transfer" | "manual";
  reference?: string;
  paidAt: Date;
  periodStart: Date;
  periodEnd: Date;
}

export interface ISubscription extends Timestamps {
  restaurantId: ObjectId;
  planId: ObjectId;
  status: SubscriptionStatus;
  trialEndsAt?: Date;
  currentPeriodStart: Date;
  renewsAt: Date;
  graceEndsAt?: Date;
  autoRenew: boolean;
  /** Price locked at assignment time so a later plan edit does not change existing MRR. */
  pricePaise: number;
  payments: ISubscriptionPayment[];
}

const PaymentSchema = new Schema<ISubscriptionPayment>(
  {
    amountPaise: { type: Number, required: true, min: 0 },
    method: { type: String, enum: ["razorpay", "bank_transfer", "manual"], required: true },
    reference: { type: String },
    paidAt: { type: Date, required: true },
    periodStart: { type: Date, required: true },
    periodEnd: { type: Date, required: true },
  },
  { _id: false }
);

const SubscriptionSchema = new Schema<ISubscription>(
  {
    restaurantId: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true, unique: true },
    planId: { type: Schema.Types.ObjectId, ref: "Plan", required: true, index: true },
    status: {
      type: String,
      enum: ["trialing", "active", "past_due", "expired", "cancelled"],
      required: true,
    },
    trialEndsAt: { type: Date },
    currentPeriodStart: { type: Date, required: true },
    renewsAt: { type: Date, required: true },
    graceEndsAt: { type: Date },
    autoRenew: { type: Boolean, default: true },
    pricePaise: { type: Number, required: true, min: 0 },
    payments: { type: [PaymentSchema], default: [] },
  },
  timestamps
);

SubscriptionSchema.index({ status: 1, renewsAt: 1 });

export const Subscription = defineModel<ISubscription>("Subscription", SubscriptionSchema);
