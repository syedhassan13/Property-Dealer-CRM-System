import mongoose, { Schema, Model } from "mongoose";
import { IActivity } from "@/lib/types";

const ActivitySchema = new Schema<IActivity>(
  {
    leadId: {
      type: Schema.Types.ObjectId,
      ref: "Lead",
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    userName: {
      type: String,
      required: true,
    },
    action: {
      type: String,
      enum: [
        "lead_created",
        "status_updated",
        "assigned",
        "reassigned",
        "notes_updated",
        "follow_up_set",
        "priority_changed",
        "lead_updated",
        "lead_deleted",
      ],
      required: true,
    },
    details: {
      type: String,
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
  }
);

ActivitySchema.index({ leadId: 1, timestamp: -1 });

const Activity: Model<IActivity> =
  mongoose.models.Activity ||
  mongoose.model<IActivity>("Activity", ActivitySchema);

export default Activity;
