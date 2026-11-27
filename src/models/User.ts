import mongoose, { Schema, Document, Model, Types } from "mongoose";

export type UserRole =
  | "super_admin"
  | "restaurant_admin"
  /** @deprecated legacy alias of restaurant_admin; removed once data is migrated in P2 */
  | "owner"
  | "manager"
  | "kitchen"
  | "waiter"
  | "cashier";

export interface IUser extends Document {
  restaurantId?: Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  title: string;
  phone?: string;
  station?: string;
  avatarUrl?: string;
  isActive: boolean;
  activationToken?: string;
  activationExpiresAt?: Date;
  isActivated: boolean;
  lastLoginAt?: Date;
  sessionVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    restaurantId: {
      type: Schema.Types.ObjectId,
      ref: "Restaurant",
      required: false,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ["super_admin", "restaurant_admin", "owner", "manager", "kitchen", "waiter", "cashier"],
      required: true,
      default: "manager",
    },
    title: { type: String, default: "Staff Member" },
    phone: { type: String },
    station: { type: String },
    avatarUrl: { type: String, default: "/images/stitch/claire-avatar.jpg" },
    isActive: { type: Boolean, default: true },
    activationToken: { type: String, index: true },
    activationExpiresAt: { type: Date },
    isActivated: { type: Boolean, default: true },
    lastLoginAt: { type: Date },
    sessionVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

UserSchema.index({ restaurantId: 1, role: 1 });

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
