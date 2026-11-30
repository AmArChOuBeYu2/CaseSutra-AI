import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { EnvConfigurationError, parsePublicEnv } from "@/lib/env";
import { parseServerEnv } from "@/lib/env.server";

describe("Environment validation", () => {
  it("accepts valid public Supabase env values", () => {
    const parsed = parsePublicEnv({
      NEXT_PUBLIC_SUPABASE_URL: "https://demo-project.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key-value",
      NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    });

    expect(parsed.NEXT_PUBLIC_SUPABASE_URL).toBe(
      "https://demo-project.supabase.co",
    );
    expect(parsed.NEXT_PUBLIC_SUPABASE_ANON_KEY).toBe("anon-key-value");
    expect(parsed.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000");
  });

  it("throws EnvConfigurationError when public Supabase URL is invalid", () => {
    expect(() =>
      parsePublicEnv({
        NEXT_PUBLIC_SUPABASE_URL: "not-a-url",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
      }),
    ).toThrow(EnvConfigurationError);
  });

  it("throws EnvConfigurationError when anon key is missing", () => {
    expect(() =>
      parsePublicEnv({
        NEXT_PUBLIC_SUPABASE_URL: "https://demo-project.supabase.co",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
      }),
    ).toThrow(EnvConfigurationError);
  });

  it("validates server-only service role key presence", () => {
    expect(
      parseServerEnv({ SUPABASE_SERVICE_ROLE_KEY: "service-role-secret" }),
    ).toEqual({ SUPABASE_SERVICE_ROLE_KEY: "service-role-secret" });

    expect(() => parseServerEnv({ SUPABASE_SERVICE_ROLE_KEY: "" })).toThrow(
      EnvConfigurationError,
    );
  });
});
