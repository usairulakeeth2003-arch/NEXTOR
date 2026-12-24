import "server-only";
import {
  getGeminiApiKey,
  getGeminiModel,
  isGeminiConfigured,
} from "@/lib/env/server-secrets";
import type { SkillGapReport, UserProfile } from "@/lib/types";

interface GeminiApiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
}

export async function generateCareerAdvice(params: {
  profile: UserProfile;
  gapReport: SkillGapReport;
  focusQuestion?: string;
}): Promise<{ model: string; advice: string }> {
  if (!isGeminiConfigured()) {
    throw new Error("GEMINI_NOT_CONFIGURED");
  }

  const apiKey = getGeminiApiKey();
  const model = getGeminiModel();

  const topGaps = params.gapReport.items
    .filter((i) => i.gap > 0)
    .slice(0, 4)
    .map((i) => `${i.skillName} (current ${i.currentScore}%, target ${i.requiredScore}%)`)
    .join(", ");

  const prompt = [
    "You are NEXTOR, a concise technical career advisor.",
    `Current Role: ${params.profile.currentRole}`,
    `Target Role: ${params.profile.targetRole}`,
    `Overall Readiness: ${params.gapReport.overallReadiness}%`,
    `Top Skill Gaps: ${topGaps || "None identified"}`,
    params.focusQuestion
      ? `Candidate Question: ${params.focusQuestion}`
      : "Provide 3 actionable next steps to close the highest-priority gaps.",
  ].join("\n");

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      // Pass API key via header on the server side only (never in URLs or client bundles)
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 450,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`GEMINI_UPSTREAM_${response.status}`);
  }

  const payload = (await response.json()) as GeminiApiResponse;
  const text =
    payload.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
      .join("")
      .trim() || "";

  if (!text) {
    throw new Error("GEMINI_EMPTY_RESPONSE");
  }

  return { model, advice: text };
}
