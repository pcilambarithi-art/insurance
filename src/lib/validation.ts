import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(255),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100, "Password is too long"),
  fullName: z.string().trim().min(2, "Full name is required").max(200),
  phone: z
    .string()
    .trim()
    .min(8, "Enter a valid phone number")
    .max(30),
  city: z.string().trim().max(150).optional().default(""),
  district: z.string().trim().max(150).optional().default(""),
  state: z.string().trim().max(150).optional().default(""),
  pincode: z.string().trim().max(20).optional().default(""),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(200),
  phone: z.string().trim().min(8, "Valid phone number is required").max(30),
  alternatePhone: z.string().trim().max(30).optional().default(""),
  dateOfBirth: z.string().trim().optional().nullable(),
  address: z.string().trim().max(1000).optional().default(""),
  city: z.string().trim().max(150).optional().default(""),
  district: z.string().trim().max(150).optional().default(""),
  state: z.string().trim().max(150).optional().default(""),
  pincode: z.string().trim().max(20).optional().default(""),
  preferredContactMode: z
    .enum(["phone", "email", "whatsapp"])
    .optional()
    .default("phone"),
});

export const hospitalSubmissionSchema = z.object({
  hospitalName: z
    .string()
    .trim()
    .min(3, "Hospital name must be at least 3 characters")
    .max(500),
  state: z.string().trim().min(2, "State is required").max(150),
  district: z.string().trim().min(2, "District is required").max(150),
  city: z.string().trim().min(2, "Place / City is required").max(150),
  address: z.string().trim().max(1000).optional().default(""),
  pincode: z.string().trim().max(32).optional().default(""),
  notes: z.string().trim().max(1000).optional().default(""),
});

export const enquiryCreateSchema = z.object({
  serviceId: z.number().int().positive().nullable().optional(),
  providerName: z.string().trim().min(1).max(150).optional().default("Galaxy Insurance"),
  serviceName: z.string().trim().min(1).max(200).optional().default("General Insurance Enquiry"),
  customerName: z.string().trim().min(2, "Your name is required").max(200),
  phone: z.string().trim().min(8, "Valid phone number is required").max(30),
  email: z.string().trim().email("Valid email address is required").max(255),
  city: z.string().trim().max(150).optional().default(""),
  subject: z.string().trim().max(300).optional().default(""),
  message: z.string().trim().min(5, "Please describe your enquiry").max(3000),
  calculatorSnapshot: z.record(z.string(), z.unknown()).nullable().optional(),
});

export const licCalculateSchema = z.object({
  planNumber: z.string().trim().min(1).max(20),
  age: z.number().int().min(0).max(85),
  sumAssured: z.number().int().min(25000).max(500000000),
  policyTerm: z.number().int().min(5).max(100),
  ppt: z.number().int().min(1).max(100).optional(),
  frequency: z.enum(["yearly", "half_yearly", "quarterly", "monthly"]),
  selectedRiders: z.array(z.string()).optional().default([]),
  includeLegacyGstComparison: z.boolean().optional().default(false),
  saveQuotation: z.boolean().optional().default(false),
});

export const adminHospitalSchema = z.object({
  providerCode: z.string().trim().min(2, "Provider code is required").max(64),
  hospitalName: z.string().trim().min(3, "Hospital name is required").max(500),
  address: z.string().trim().max(1000).optional().default(""),
  city: z.string().trim().min(2, "City / Place is required").max(150),
  pincode: z.string().trim().max(32).optional().default(""),
  district: z.string().trim().min(2, "District is required").max(150),
  state: z.string().trim().min(2, "State is required").max(150),
  isActive: z.boolean().optional().default(true),
});

export const adminSubmissionReviewSchema = z.object({
  action: z.enum(["approve", "reject"]),
  hospitalName: z.string().trim().min(3).max(500),
  state: z.string().trim().min(2).max(150),
  district: z.string().trim().min(2).max(150),
  city: z.string().trim().min(2).max(150),
  address: z.string().trim().max(1000).optional().default(""),
  pincode: z.string().trim().max(32).optional().default(""),
  providerCode: z.string().trim().max(64).optional().default(""),
  reviewNotes: z.string().trim().max(1000).optional().default(""),
});

export const adminProviderSchema = z.object({
  slug: z.string().trim().min(2).max(120).optional(),
  name: z.string().trim().min(2).max(255),
  shortName: z.string().trim().min(1).max(80),
  category: z.string().trim().min(2).max(80),
  tagline: z.string().trim().max(300).optional().default(""),
  description: z.string().trim().max(3000).optional().default(""),
  websiteUrl: z.string().trim().max(300).optional().default(""),
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().int().optional().default(100),
});

export const adminServiceSchema = z.object({
  providerId: z.number().int().positive(),
  slug: z.string().trim().min(2).max(150).optional(),
  title: z.string().trim().min(2).max(255),
  category: z.string().trim().min(2).max(100),
  summary: z.string().trim().max(1000).optional().default(""),
  description: z.string().trim().max(5000).optional().default(""),
  assistancePoints: z.array(z.string().trim()).optional().default([]),
  disclaimer: z.string().trim().max(1000).optional().default(""),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().int().optional().default(100),
});

export const adminEnquiryUpdateSchema = z.object({
  status: z.enum(["new", "in_review", "contacted", "quoted", "closed"]),
  remarks: z.string().trim().max(1000).optional().default(""),
  assignedAdminNotes: z.string().trim().max(2000).optional().default(""),
});
