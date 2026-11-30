"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { onboardingSchema } from "@/lib/validations/auth";
import { ErrorBanner } from "@/components/ui/state-cards";

export function OnboardingForm({
  defaultFullName,
}: {
  defaultFullName: string;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(defaultFullName);
  const [firmName, setFirmName] = useState("");
  const [barCouncilId, setBarCouncilId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = onboardingSchema.safeParse({
      fullName,
      firmName,
      barCouncilId,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid firm details.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(payload.error ?? "Failed to finish firm setup.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to complete onboarding.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? <ErrorBanner title="Setup error" message={error} /> : null}

      <div>
        <label
          htmlFor="onboardFullName"
          className="block text-sm font-medium text-slate-700"
        >
          Your Full Name
        </label>
        <input
          id="onboardFullName"
          type="text"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
        />
      </div>

      <div>
        <label
          htmlFor="onboardFirmName"
          className="block text-sm font-medium text-slate-700"
        >
          Law Firm / Chambers Name
        </label>
        <input
          id="onboardFirmName"
          type="text"
          required
          value={firmName}
          onChange={(e) => setFirmName(e.target.value)}
          placeholder="Chambers of Senior Counsel"
          className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
        />
      </div>

      <div>
        <label
          htmlFor="onboardBarId"
          className="block text-sm font-medium text-slate-700"
        >
          Bar Council Enrolment No.{" "}
          <span className="text-xs font-normal text-slate-400">(Optional)</span>
        </label>
        <input
          id="onboardBarId"
          type="text"
          value={barCouncilId}
          onChange={(e) => setBarCouncilId(e.target.value)}
          placeholder="MAH/2041/2019"
          className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
      >
        {loading ? "Saving chambers..." : "Complete Chambers Setup"}
      </button>
    </form>
  );
}
