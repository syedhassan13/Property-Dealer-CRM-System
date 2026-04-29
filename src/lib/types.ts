import { Types } from "mongoose";

// ─── User Types ───
export type UserRole = "admin" | "agent";

export interface IUser {
  _id: Types.ObjectId;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  phone: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Lead Types ───
export type LeadStatus =
  | "New"
  | "Contacted"
  | "Qualified"
  | "In Progress"
  | "Negotiation"
  | "Closed"
  | "Lost";

export type LeadPriority = "High" | "Medium" | "Low";

export type LeadSource =
  | "Facebook Ads"
  | "Walk-in"
  | "Website"
  | "Referral"
  | "Phone Inquiry"
  | "Other";

export interface ILead {
  _id: Types.ObjectId;
  name: string;
  email: string;
  phone: string;
  propertyInterest: string;
  budget: number;
  status: LeadStatus;
  priority: LeadPriority;
  score: number;
  source: LeadSource;
  notes: string;
  assignedTo: Types.ObjectId | null;
  followUpDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Activity Types ───
export type ActivityAction =
  | "lead_created"
  | "status_updated"
  | "assigned"
  | "reassigned"
  | "notes_updated"
  | "follow_up_set"
  | "priority_changed"
  | "lead_updated"
  | "lead_deleted";

export interface IActivity {
  _id: Types.ObjectId;
  leadId: Types.ObjectId;
  userId: Types.ObjectId;
  userName: string;
  action: ActivityAction;
  details: string;
  timestamp: Date;
}

// ─── Notification Types ───
export type NotificationType =
  | "lead_created"
  | "lead_assigned"
  | "lead_updated"
  | "follow_up_due"
  | "priority_change";

export interface INotification {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  message: string;
  type: NotificationType;
  read: boolean;
  relatedLead: Types.ObjectId | null;
  createdAt: Date;
}
