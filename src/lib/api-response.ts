import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiAuthError } from "@/lib/auth";
import { EnvConfigurationError } from "@/lib/env";
import { PdfExtractionError } from "@/lib/pdf/extract";

export const uuidSchema = z.string().uuid("Invalid UUID identifier");

export function jsonError(
  message: string,
  status = 400,
  details?: unknown,
) {
  return NextResponse.json(
    {
      error: message,
      ...(details !== undefined ? { details } : {}),
    },
    { status },
  );
}

export function handleApiError(error: unknown) {
  if (error instanceof ApiAuthError) {
    return jsonError(error.message, error.status);
  }
  if (error instanceof EnvConfigurationError) {
    return jsonError(error.message, 503);
  }
  if (error instanceof PdfExtractionError) {
    return jsonError(error.message, 422);
  }
  if (error instanceof z.ZodError) {
    return jsonError(
      error.issues[0]?.message ?? "Invalid request payload",
      400,
      error.flatten(),
    );
  }
  console.error("Unhandled API error:", error);
  return jsonError("An unexpected server error occurred.", 500);
}
