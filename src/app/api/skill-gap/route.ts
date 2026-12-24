import { NextResponse } from "next/server";
import { computeSkillGapReport } from "@/lib/nextor-service";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";

export async function GET() {
  const auth = await requireAuthenticatedUser("skill_gap:read");
  if (auth.errorResponse) return auth.errorResponse;

  return NextResponse.json(
    await computeSkillGapReport({
      userId: auth.user.id,
      email: auth.user.email,
      fullName:
        typeof auth.user.user_metadata?.full_name === "string"
          ? auth.user.user_metadata.full_name
          : undefined,
    })
  );
}
