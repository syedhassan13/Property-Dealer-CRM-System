import mongoose, { Schema, Model } from "mongoose";
import { INotification } from "@/lib/types";

const NotificationSchema = new Schema<INotification>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    message: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: [
        "lead_created",
        "lead_assigned",
        "lead_updated",
        "follow_up_due",
        "priority_change",
      ],
      required: true,
    },
    read: {
      type: Boolean,
      default: false,
    },
    relatedLead: {
      type: Schema.Types.ObjectId,
      ref: "Lead",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

NotificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

const Notification: Model<INotification> =
  mongoose.models.Notification ||
  mongoose.model<INotification>("Notification", NotificationSchema);

export default Notification;
