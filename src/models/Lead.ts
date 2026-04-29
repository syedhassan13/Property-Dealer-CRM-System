import mongoose, { Schema, Model } from "mongoose";
import { ILead } from "@/lib/types";

const LeadSchema = new Schema<ILead>(
  {
    name: {
      type: String,
      required: [true, "Lead name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
    },
    propertyInterest: {
      type: String,
      required: [true, "Property interest is required"],
      trim: true,
    },
    budget: {
      type: Number,
      required: [true, "Budget is required"],
      min: [0, "Budget cannot be negative"],
    },
    status: {
      type: String,
      enum: ["New", "Contacted", "Qualified", "In Progress", "Negotiation", "Closed", "Lost"],
      default: "New",
    },
    priority: {
      type: String,
      enum: ["High", "Medium", "Low"],
      default: "Low",
    },
    score: {
      type: Number,
      default: 0,
    },
    source: {
      type: String,
      enum: ["Facebook Ads", "Walk-in", "Website", "Referral", "Phone Inquiry", "Other"],
      default: "Other",
    },
    notes: {
      type: String,
      default: "",
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    followUpDate: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// ─── Lead Scoring Middleware (pre-save hook) ───
// Automatically calculates score and priority based on budget
LeadSchema.pre("save", function () {
  if (this.isModified("budget") || this.isNew) {
    const budget = this.budget;

    if (budget > 20000000) {
      // Budget > 20M → High Priority
      this.score = 100;
      this.priority = "High";
    } else if (budget >= 10000000 && budget <= 20000000) {
      // Budget 10M–20M → Medium Priority
      this.score = 50;
      this.priority = "Medium";
    } else {
      // Budget < 10M → Low Priority
      this.score = 20;
      this.priority = "Low";
    }
  }
});

// Index for common queries
LeadSchema.index({ status: 1 });
LeadSchema.index({ priority: 1 });
LeadSchema.index({ assignedTo: 1 });
LeadSchema.index({ score: -1 });
LeadSchema.index({ followUpDate: 1 });

const Lead: Model<ILead> =
  mongoose.models.Lead || mongoose.model<ILead>("Lead", LeadSchema);

export default Lead;
