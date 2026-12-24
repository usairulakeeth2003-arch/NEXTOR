import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateCareerAdvice } from "@/lib/ai/gemini-server";
import { isGeminiConfigured } from "@/lib/env/server-secrets";
import { computeSkillGapReport, getUserProfile } from "@/lib/nextor-service";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";
import { parseJsonBody } from "@/lib/validation/request";

const careerAdviceRequestSchema = z
  .object({
    question: z
      .string()
      .trim()
      .max(300, "Question must be 300 characters or fewer.")
      .refine(
        (val) => !/[<>]|\p{Cc}/u.test(val),
        "Question contains disallowed characters."
      )
      .optional(),
  })
  .strict();

export async function POST(request: NextRequest) {
  const auth = await requireAuthenticatedUser("skill_gap:read");
  if (auth.errorResponse) return auth.errorResponse;

  const parsed = await parseJsonBody(request, careerAdviceRequestSchema);
  if (parsed.errorResponse) return parsed.errorResponse;

  if (!isGeminiConfigured()) {
    return NextResponse.json(
      {
        error:
          "AI guidance service is not configured on the server. Set GEMINI_API_KEY in .env.local.",
      },
      { status: 503 }
    );
  }

  const seed = {
    userId: auth.user.id,
    email: auth.user.email,
    fullName:
      typeof auth.user.user_metadata?.full_name === "string"
        ? auth.user.user_metadata.full_name
        : undefined,
  };

  try {
    const [profile, gapReport] = await Promise.all([
      getUserProfile(seed),
      computeSkillGapReport(seed),
    ]);

    const result = await generateCareerAdvice({
      profile,
      gapReport,
      focusQuestion: parsed.data.question,
    });

    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    // Return a generic error without exposing server credentials or raw upstream headers
    return NextResponse.json(
      { error: "Unable to generate AI career advice at this time." },
      { status: 502 }
    );
  }
}
