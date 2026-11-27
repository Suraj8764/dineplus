import { Schema } from "mongoose";
import { defineModel, type ObjectId } from "./_define";

export type InvitePurpose = "owner_activation" | "staff_invite" | "password_reset";

export interface IInviteToken {
  restaurantId?: ObjectId;
  userId: ObjectId;
  purpose: InvitePurpose;
  /** SHA-256 of the raw token; the raw token is only ever shown/sent once. */
  tokenHash: string;
  expiresAt: Date;
  usedAt?: Date;
  createdAt: Date;
}

const InviteTokenSchema = new Schema<IInviteToken>(
  {
    restaurantId: { type: Schema.Types.ObjectId, ref: "Restaurant", index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    purpose: { type: String, enum: ["owner_activation", "staff_invite", "password_reset"], required: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Mongo removes expired tokens a day after expiry.
InviteTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 86400 });

export const InviteToken = defineModel<IInviteToken>("InviteToken", InviteTokenSchema);
