import { Schema } from "mongoose";
import { defineModel, tenantField, timestamps, type ObjectId, type Timestamps } from "./_define";

export interface IStaffAssignment extends Timestamps {
  restaurantId: ObjectId;
  userId: ObjectId;
  branchId?: ObjectId;
  tableIds: ObjectId[];
  isActive: boolean;
}

const StaffAssignmentSchema = new Schema<IStaffAssignment>(
  {
    ...tenantField,
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    branchId: { type: Schema.Types.ObjectId, ref: "Branch" },
    tableIds: [{ type: Schema.Types.ObjectId, ref: "Table" }],
    isActive: { type: Boolean, default: true },
  },
  timestamps
);

StaffAssignmentSchema.index({ restaurantId: 1, userId: 1 }, { unique: true });

export const StaffAssignment = defineModel<IStaffAssignment>("StaffAssignment", StaffAssignmentSchema);
