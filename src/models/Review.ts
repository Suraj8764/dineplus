import { Schema } from "mongoose";
import { defineModel, tenantField, type ObjectId } from "./_define";

export interface IReview {
  restaurantId: ObjectId;
  orderId: ObjectId;
  tableId?: ObjectId;
  rating: number;
  comment: string;
  createdAt: Date;
}

const ReviewSchema = new Schema<IReview>(
  {
    ...tenantField,
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    tableId: { type: Schema.Types.ObjectId, ref: "Table" },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: "", maxlength: 1000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

ReviewSchema.index({ restaurantId: 1, createdAt: -1 });
ReviewSchema.index({ restaurantId: 1, orderId: 1 }, { unique: true });

export const Review = defineModel<IReview>("Review", ReviewSchema);
