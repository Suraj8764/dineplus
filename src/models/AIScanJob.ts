import { Schema } from "mongoose";
import { defineModel, tenantField, timestamps, type ObjectId, type Timestamps } from "./_define";

export type AIScanStatus = "queued" | "processing" | "needs_review" | "completed" | "failed";

export interface IAIScanFile {
  url: string;
  kind: "image" | "pdf";
  pages: number;
}

export interface IAIScanJob extends Timestamps {
  restaurantId: ObjectId;
  createdBy: ObjectId;
  status: AIScanStatus;
  files: IAIScanFile[];
  pageCount: number;
  /** Zod-validated draft items; never published without explicit owner approval. */
  draftItems: unknown[];
  error?: string;
  completedAt?: Date;
}

const AIScanJobSchema = new Schema<IAIScanJob>(
  {
    ...tenantField,
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status: {
      type: String,
      enum: ["queued", "processing", "needs_review", "completed", "failed"],
      default: "queued",
    },
    files: {
      type: [
        new Schema<IAIScanFile>(
          {
            url: { type: String, required: true },
            kind: { type: String, enum: ["image", "pdf"], required: true },
            pages: { type: Number, default: 1, min: 1 },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    pageCount: { type: Number, default: 0, min: 0 },
    draftItems: { type: [Schema.Types.Mixed], default: [] },
    error: { type: String },
    completedAt: { type: Date },
  },
  timestamps
);

AIScanJobSchema.index({ restaurantId: 1, createdAt: -1 });

export const AIScanJob = defineModel<IAIScanJob>("AIScanJob", AIScanJobSchema);
