import { z } from "zod";

// ─── Signup Validation ───
export const signupSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(50),
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(100),
  phone: z
    .string()
    .min(10, "Phone number must be at least 10 digits")
    .max(15),
  role: z.enum(["admin", "agent"]).optional().default("agent"),
});

// ─── Login Validation ───
export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

// ─── Lead Validation ───
export const createLeadSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().email("Invalid email address"),
  phone: z.string().min(10, "Phone number must be at least 10 digits").max(15),
  propertyInterest: z.string().min(2, "Property interest is required"),
  budget: z.number().min(0, "Budget cannot be negative"),
  source: z
    .enum([
      "Facebook Ads",
      "Walk-in",
      "Website",
      "Referral",
      "Phone Inquiry",
      "Other",
    ])
    .optional()
    .default("Other"),
  notes: z.string().optional().default(""),
  status: z
    .enum([
      "New",
      "Contacted",
      "Qualified",
      "In Progress",
      "Negotiation",
      "Closed",
      "Lost",
    ])
    .optional()
    .default("New"),
});

export const updateLeadSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  email: z.string().email().optional(),
  phone: z.string().min(10).max(15).optional(),
  propertyInterest: z.string().min(2).optional(),
  budget: z.number().min(0).optional(),
  status: z
    .enum([
      "New",
      "Contacted",
      "Qualified",
      "In Progress",
      "Negotiation",
      "Closed",
      "Lost",
    ])
    .optional(),
  source: z
    .enum([
      "Facebook Ads",
      "Walk-in",
      "Website",
      "Referral",
      "Phone Inquiry",
      "Other",
    ])
    .optional(),
  notes: z.string().optional(),
  followUpDate: z.string().nullable().optional(),
});

export const assignLeadSchema = z.object({
  agentId: z.string().min(1, "Agent ID is required"),
});

// ─── Validation helper ───
export function validateRequest<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; errors: string[] } {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const zodError = result.error as any;
  const errors = zodError.errors?.map(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (err: any) => `${err.path.join(".")}: ${err.message}`
  ) || [];
  return { success: false, errors };
}
