import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { getSafeRedirectPath } from "@/lib/auth";
import {
  deduplicateMemberAssignments,
  validateFirmMembers,
} from "@/lib/services/cases";

describe("Redirect safety and firm-level member authorization", () => {
  it("prevents open-redirect URLs and preserves safe internal routes", () => {
    expect(getSafeRedirectPath("/cases/123")).toBe("/cases/123");
    expect(getSafeRedirectPath("https://evil.example/phish")).toBe(
      "/dashboard",
    );
    expect(getSafeRedirectPath("//evil.example/phish")).toBe("/dashboard");
    expect(getSafeRedirectPath(null)).toBe("/dashboard");
  });

  it("deduplicates repeated case member assignments keeping latest role", () => {
    const result = deduplicateMemberAssignments([
      { userId: "u1", caseRole: "counsel" },
      { userId: "u2", caseRole: "paralegal" },
      { userId: "u1", caseRole: "lead_counsel" },
    ]);

    expect(result).toEqual([
      { userId: "u1", caseRole: "lead_counsel" },
      { userId: "u2", caseRole: "paralegal" },
    ]);
  });

  it("rejects assigning users who do not belong to the caller's firm", async () => {
    const firmUserId = "11111111-1111-4111-8111-111111111111";
    const outsiderUserId = "22222222-2222-4222-8222-222222222222";

    const fakeSupabase = {
      from: () => ({
        select: () => ({
          eq: () => ({
            in: async () => ({
              data: [{ id: firmUserId }],
              error: null,
            }),
          }),
        }),
      }),
    };

    const result = await validateFirmMembers(
      fakeSupabase as never,
      "firm-1",
      [
        { userId: firmUserId, caseRole: "lead_counsel" },
        { userId: outsiderUserId, caseRole: "counsel" },
      ],
    );

    expect(result.ok).toBe(false);
  });
});
