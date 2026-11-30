import "server-only";
import { z } from "zod";
import { EnvConfigurationError } from "@/lib/env";

const serverEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z
    .string()
    .trim()
    .min(1, "SUPABASE_SERVICE_ROLE_KEY is required for admin operations"),
});

export function parseServerEnv(input: {
  SUPABASE_SERVICE_ROLE_KEY?: string;
}): { SUPABASE_SERVICE_ROLE_KEY: string } {
  const result = serverEnvSchema.safeParse(input);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new EnvConfigurationError(
      `Invalid server environment configuration: ${issues}`,
    );
  }
  return result.data;
}

export function getServerAdminEnv(): { SUPABASE_SERVICE_ROLE_KEY: string } {
  return parseServerEnv({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  });
}
