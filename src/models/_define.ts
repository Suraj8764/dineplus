import mongoose, { Schema, type Model, type SchemaDefinition, type SchemaOptions, type Types } from "mongoose";

export type ObjectId = Types.ObjectId;

/** Reuses the compiled model during dev hot reloads. */
export function defineModel<T>(name: string, schema: Schema<T>): Model<T> {
  return (mongoose.models[name] as Model<T> | undefined) ?? mongoose.model<T>(name, schema);
}

/** Every tenant-owned collection carries a required, indexed restaurantId. */
export const tenantField = {
  restaurantId: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true, index: true },
} satisfies SchemaDefinition;

export const timestamps: SchemaOptions = { timestamps: true };

export interface Timestamps {
  createdAt: Date;
  updatedAt: Date;
}
