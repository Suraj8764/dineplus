import { Schema } from "mongoose";
import { defineModel, tenantField, type ObjectId } from "./_define";

export interface ICounter {
  restaurantId: ObjectId;
  key: string;
  seq: number;
}

const CounterSchema = new Schema<ICounter>({
  ...tenantField,
  key: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

CounterSchema.index({ restaurantId: 1, key: 1 }, { unique: true });

export const Counter = defineModel<ICounter>("Counter", CounterSchema);

/** Atomic per-restaurant sequence (e.g. human-readable order numbers). */
export async function nextSequence(restaurantId: ObjectId, key: string): Promise<number> {
  const doc = await Counter.findOneAndUpdate(
    { restaurantId, key },
    { $inc: { seq: 1 } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).lean();
  return doc!.seq;
}
