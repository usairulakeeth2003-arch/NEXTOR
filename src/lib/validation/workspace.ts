import { z } from "zod";

const DISALLOWED_HTML_OR_CTRL = /[<>]|\p{Cc}/u;

function safePlainText(min: number, max: number, label: string) {
  return z
    .string()
    .trim()
    .min(min, `${label} must be at least ${min} character(s).`)
    .max(max, `${label} must be ${max} characters or fewer.`)
    .refine(
      (val) => !DISALLOWED_HTML_OR_CTRL.test(val),
      `${label} contains disallowed characters (<, >, or control characters).`
    );
}

export const skillCategorySchema = z.enum([
  "Frontend",
  "Backend",
  "Data & AI",
  "Cloud & DevOps",
  "Core CS",
]);

export const skillLevelSchema = z.enum([
  "Beginner",
  "Intermediate",
  "Advanced",
  "Expert",
]);

export const userSkillSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1, "Skill ID is required.")
    .max(64, "Skill ID is too long.")
    .regex(/^[a-zA-Z0-9_-]+$/, "Invalid skill ID format."),
  name: safePlainText(1, 60, "Skill name"),
  category: skillCategorySchema,
  level: skillLevelSchema,
  score: z
    .number()
    .int("Skill score must be an integer.")
    .min(0, "Skill score must be between 0 and 100.")
    .max(100, "Skill score must be between 0 and 100."),
});

export const addSkillInputSchema = z.object({
  name: safePlainText(1, 60, "Skill name"),
  category: skillCategorySchema,
  score: z
    .number()
    .int("Skill score must be an integer.")
    .min(10, "Initial skill score must be between 10 and 100.")
    .max(100, "Initial skill score must be between 10 and 100."),
});

export const updateProfileSchema = z
  .object({
    fullName: safePlainText(2, 80, "Full name").optional(),
    email: z
      .string()
      .trim()
      .email("Enter a valid email address.")
      .max(120, "Email must be 120 characters or fewer.")
      .optional(),
    location: safePlainText(1, 80, "Location").optional(),
    currentRole: safePlainText(2, 80, "Current role").optional(),
    targetRole: safePlainText(2, 80, "Target role").optional(),
    yearsExperience: z
      .number()
      .int("Years of experience must be a whole number.")
      .min(0, "Years of experience cannot be negative.")
      .max(40, "Years of experience cannot exceed 40.")
      .optional(),
    bio: z
      .string()
      .trim()
      .max(600, "Professional summary must be 600 characters or fewer.")
      .refine(
        (val) => !DISALLOWED_HTML_OR_CTRL.test(val),
        "Professional summary contains disallowed characters."
      )
      .optional(),
    skills: z
      .array(userSkillSchema)
      .max(40, "You can track up to 40 skills.")
      .optional(),
  })
  .strict();

export const toggleLearningModuleSchema = z
  .object({
    moduleId: z
      .string()
      .trim()
      .min(1, "moduleId is required.")
      .max(64, "moduleId is too long.")
      .regex(/^[a-zA-Z0-9_-]+$/, "Invalid moduleId format."),
    completed: z.boolean(),
  })
  .strict();

export const toggleSavedJobSchema = z
  .object({
    jobId: z
      .string()
      .trim()
      .min(1, "jobId is required.")
      .max(64, "jobId is too long.")
      .regex(/^[a-zA-Z0-9_-]+$/, "Invalid jobId format."),
    saved: z.boolean(),
  })
  .strict();

export const systemSettingsSchema = z
  .object({
    appName: safePlainText(2, 60, "Application name"),
    description: safePlainText(2, 300, "Application description"),
    contactEmail: z
      .string()
      .trim()
      .email("Enter a valid contact email.")
      .max(120, "Contact email must be 120 characters or fewer."),
    language: z.enum(["English"]),
    registrationEnabled: z.boolean(),
    emailVerification: z.boolean(),
    adminApproval: z.boolean(),
    defaultRole: z.enum(["user"]),
    sessionTimeout: z.enum(["15", "30", "60", "120"]),
    maxLoginAttempts: z.number().int().min(3).max(50),
    accountLockout: z.boolean(),
    strongPassword: z.boolean(),
    maintenanceMode: z.boolean(),
    maintenanceMessage: safePlainText(1, 300, "Maintenance message"),
  })
  .strict();

export type SystemSettingsInput = z.infer<typeof systemSettingsSchema>;
