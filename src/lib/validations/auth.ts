import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid work email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const signupSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(120, "Full name must be under 120 characters"),
  firmName: z
    .string()
    .trim()
    .min(2, "Law firm / chambers name must be at least 2 characters")
    .max(160, "Firm name must be under 160 characters"),
  barCouncilId: z
    .string()
    .trim()
    .max(60, "Bar Council ID must be under 60 characters")
    .optional()
    .or(z.literal("")),
  email: z.string().trim().email("Enter a valid work email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be under 128 characters"),
});

export const onboardingSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(120, "Full name must be under 120 characters"),
  firmName: z
    .string()
    .trim()
    .min(2, "Firm name must be at least 2 characters")
    .max(160, "Firm name must be under 160 characters"),
  barCouncilId: z
    .string()
    .trim()
    .max(60, "Bar Council ID must be under 60 characters")
    .optional()
    .or(z.literal("")),
});

export const updateProfileSettingsSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(120, "Full name must be under 120 characters"),
  barCouncilId: z
    .string()
    .trim()
    .max(60, "Bar Council ID must be under 60 characters")
    .optional()
    .nullable(),
  firmName: z
    .string()
    .trim()
    .min(2, "Firm name must be at least 2 characters")
    .max(160, "Firm name must be under 160 characters")
    .optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
export type OnboardingInput = z.infer<typeof onboardingSchema>;
export type UpdateProfileSettingsInput = z.infer<
  typeof updateProfileSettingsSchema
>;
