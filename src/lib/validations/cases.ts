import { z } from "zod";

export const caseTypeEnum = z.enum([
  "civil",
  "criminal",
  "writ",
  "commercial",
  "arbitration",
  "family",
  "insolvency",
  "tax",
  "labour",
  "other",
]);

export const caseStatusEnum = z.enum([
  "active",
  "pending_filing",
  "stayed",
  "disposed",
  "archived",
]);

export const caseStageEnum = z.enum([
  "filing",
  "notice",
  "pleadings",
  "issues_framing",
  "evidence",
  "arguments",
  "reserved_for_orders",
  "compliance",
  "appeal",
  "closed",
]);

export const caseMemberRoleEnum = z.enum([
  "lead_counsel",
  "counsel",
  "paralegal",
  "observer",
]);

export const caseMemberAssignmentSchema = z.object({
  userId: z.string().uuid("Invalid member user ID"),
  caseRole: caseMemberRoleEnum.default("counsel"),
});

const optionalDateString = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value),
    "Hearing date must be in YYYY-MM-DD format",
  )
  .transform((value) => (value === "" ? null : value));

export const createCaseSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Case title must be at least 2 characters")
    .max(240, "Case title must be under 240 characters"),
  caseNumber: z
    .string()
    .trim()
    .min(1, "Case number is required")
    .max(120, "Case number must be under 120 characters"),
  cnrNumber: z
    .string()
    .trim()
    .max(32, "CNR number must be under 32 characters")
    .optional()
    .nullable()
    .transform((value) => (value && value.length > 0 ? value : null)),
  courtName: z
    .string()
    .trim()
    .min(2, "Court or forum name is required")
    .max(200, "Court name must be under 200 characters"),
  caseType: caseTypeEnum,
  petitioner: z
    .string()
    .trim()
    .min(1, "Petitioner / Appellant name is required")
    .max(240, "Petitioner name must be under 240 characters"),
  respondent: z
    .string()
    .trim()
    .min(1, "Respondent / Defendant name is required")
    .max(240, "Respondent name must be under 240 characters"),
  status: caseStatusEnum.default("active"),
  stage: caseStageEnum.default("pleadings"),
  nextHearingDate: optionalDateString.optional().nullable(),
  notes: z
    .string()
    .trim()
    .max(5000, "Notes must be under 5000 characters")
    .optional()
    .nullable()
    .transform((value) => (value && value.length > 0 ? value : null)),
  members: z.array(caseMemberAssignmentSchema).max(50).optional().default([]),
});

export const updateCaseSchema = createCaseSchema.partial().extend({
  archived: z.boolean().optional(),
});

export type CreateCaseInput = z.infer<typeof createCaseSchema>;
export type UpdateCaseInput = z.infer<typeof updateCaseSchema>;
