import { z } from "zod";

// Base schemas
export const emailSchema = z.string().email("Invalid email address");
export const phoneSchema = z.string().regex(/^[0-9+\-\s()]+$/, "Invalid phone number");
export const passwordSchema = z.string().min(8, "Password must be at least 8 characters");

// User/Profile schemas
export const profileSchema = z.object({
  fullname: z.string().min(2, "Full name must be at least 2 characters"),
  email: emailSchema,
  phone: phoneSchema.optional(),
  role: z.enum(["merchandiser", "distributor", "manager", "admin", "user"]),
  region: z.string().min(1, "Region is required"),
  address: z.string().min(5, "Address must be at least 5 characters"),
  city: z.string().min(1, "City is required"),
  state: z.string().min(1, "State is required"),
  postal_code: z.string().regex(/^[0-9]{6}$/, "Invalid postal code").optional(),
  experience_years: z.string().optional(),
  education: z.string().optional(),
  assigned_area: z.string().optional(),
  transport_mode: z.string().optional(),
  bank_details: z.string().optional(),
  emergency_contact: z.string().optional(),
  notes: z.string().optional(),
  access_code: z.string().optional(),
});

// Store schemas
export const storeSchema = z.object({
  name: z.string().min(2, "Store name must be at least 2 characters"),
  address: z.string().min(10, "Address must be at least 10 characters"),
  city: z.string().min(1, "City is required"),
  state: z.string().min(1, "State is required"),
  postal_code: z.string().regex(/^[0-9]{6}$/, "Invalid postal code").optional(),
  phone: phoneSchema.optional(),
  email: emailSchema.optional(),
  owner_name: z.string().min(2, "Owner name must be at least 2 characters"),
  beat: z.string().min(1, "Beat is required"),
  store_type: z.enum(["retail", "wholesale", "distributor"]).optional(),
  is_active: z.boolean().default(true),
});

// Product schemas
export const productSchema = z.object({
  name: z.string().min(2, "Product name must be at least 2 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  mrp: z.number().positive("MRP must be a positive number"),
  category: z.string().min(1, "Category is required"),
  sku: z.string().min(1, "SKU is required"),
  hsn_code: z.string().regex(/^[0-9]{4,8}$/, "Invalid HSN code"),
  gst_percentage: z.number().min(0).max(100, "GST percentage must be between 0 and 100"),
  max_discount: z.number().min(0).max(100, "Max discount must be between 0 and 100"),
  is_active: z.boolean().default(true),
});

// Order schemas
export const orderItemSchema = z.object({
  product_id: z.string().uuid("Invalid product ID"),
  quantity: z.number().positive("Quantity must be positive"),
  price: z.number().positive("Price must be positive"),
});

export const orderSchema = z.object({
  storeid: z.string().uuid("Invalid store ID"),
  totalamount: z.number().positive("Total amount must be positive"),
  payment_method: z.enum(["cash", "credit", "upi", "card"]),
  payment_status: z.enum(["pending", "paid", "failed"]).default("pending"),
  items: z.array(orderItemSchema).min(1, "At least one item is required"),
  notes: z.string().optional(),
});

// Visit schemas
export const visitSchema = z.object({
  storeid: z.string().uuid("Invalid store ID"),
  merchandiserid: z.string().uuid("Invalid merchandiser ID"),
  visitdate: z.string().datetime("Invalid visit date"),
  questionnaire_data: z.record(z.any()).optional(),
  status: z.enum(["scheduled", "in_progress", "completed", "cancelled"]).default("scheduled"),
  notes: z.string().optional(),
});

// Expense schemas
export const expenseSchema = z.object({
  merchandiserid: z.string().uuid("Invalid merchandiser ID"),
  category: z.string().min(1, "Category is required"),
  amount: z.number().positive("Amount must be positive"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  date: z.string().datetime("Invalid date"),
  receipt_url: z.string().url("Invalid receipt URL").optional(),
  status: z.enum(["pending", "approved", "rejected"]).default("pending"),
});

// Leave request schemas
export const leaveRequestSchema = z.object({
  merchandiserid: z.string().uuid("Invalid merchandiser ID"),
  leave_type: z.enum(["sick", "casual", "annual", "other"]),
  start_date: z.string().datetime("Invalid start date"),
  end_date: z.string().datetime("Invalid end date"),
  reason: z.string().min(10, "Reason must be at least 10 characters"),
  status: z.enum(["pending", "approved", "rejected"]).default("pending"),
});

// Announcement schemas
export const announcementSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters"),
  content: z.string().min(20, "Content must be at least 20 characters"),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  target_audience: z.array(z.string()).min(1, "At least one target audience is required"),
  is_active: z.boolean().default(true),
});

// Issue report schemas
export const issueReportSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters"),
  description: z.string().min(20, "Description must be at least 20 characters"),
  category: z.enum(["technical", "billing", "product", "service", "other"]),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  status: z.enum(["open", "in_progress", "resolved", "closed"]).default("open"),
  assigned_to: z.string().uuid("Invalid assignee ID").optional(),
});

// Search and filter schemas
export const searchSchema = z.object({
  query: z.string().min(1, "Search query is required"),
  filters: z.record(z.any()).optional(),
  page: z.number().min(1, "Page must be at least 1").default(1),
  limit: z.number().min(1).max(100, "Limit must be between 1 and 100").default(10),
});

export const dateRangeSchema = z.object({
  from: z.string().datetime("Invalid start date"),
  to: z.string().datetime("Invalid end date"),
}).refine((data) => new Date(data.from) <= new Date(data.to), {
  message: "Start date must be before or equal to end date",
});

// File upload schemas
export const fileUploadSchema = z.object({
  file: z.instanceof(File),
  maxSize: z.number().default(5 * 1024 * 1024), // 5MB
  allowedTypes: z.array(z.string()).default(["image/jpeg", "image/png", "image/webp"]),
});

// Validation functions
export function validateFile(file: File, maxSize = 5 * 1024 * 1024, allowedTypes = ["image/jpeg", "image/png", "image/webp"]) {
  const errors: string[] = [];

  if (file.size > maxSize) {
    errors.push(`File size must be less than ${Math.round(maxSize / 1024 / 1024)}MB`);
  }

  if (!allowedTypes.includes(file.type)) {
    errors.push(`File type must be one of: ${allowedTypes.join(", ")}`);
  }

  return errors;
}

export function validatePhoneNumber(phone: string): boolean {
  const phoneRegex = /^[0-9+\-\s()]{10,15}$/;
  return phoneRegex.test(phone);
}

export function validatePostalCode(postalCode: string): boolean {
  const postalRegex = /^[0-9]{6}$/;
  return postalRegex.test(postalCode);
}

export function validateHSNCode(hsnCode: string): boolean {
  const hsnRegex = /^[0-9]{4,8}$/;
  return hsnRegex.test(hsnCode);
}

// Sanitization functions
export function sanitizeString(input: string): string {
  return input.trim().replace(/[<>]/g, "");
}

export function sanitizeEmail(email: string): string {
  return email.toLowerCase().trim();
}

export function sanitizePhone(phone: string): string {
  return phone.replace(/[^\d+\-\s()]/g, "");
}

// Type exports
export type ProfileInput = z.infer<typeof profileSchema>;
export type StoreInput = z.infer<typeof storeSchema>;
export type ProductInput = z.infer<typeof productSchema>;
export type OrderInput = z.infer<typeof orderSchema>;
export type VisitInput = z.infer<typeof visitSchema>;
export type ExpenseInput = z.infer<typeof expenseSchema>;
export type LeaveRequestInput = z.infer<typeof leaveRequestSchema>;
export type AnnouncementInput = z.infer<typeof announcementSchema>;
export type IssueReportInput = z.infer<typeof issueReportSchema>; 