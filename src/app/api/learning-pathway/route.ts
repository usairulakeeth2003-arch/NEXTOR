import { NextRequest, NextResponse } from "next/server";
import {
  getLearningPathway,
  isKnownModuleId,
  toggleLearningModule,
} from "@/lib/nextor-service";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";
import { parseJsonBody } from "@/lib/validation/request";
import { toggleLearningModuleSchema } from "@/lib/validation/workspace";

function toSeed(user: { id: string; email?: string; user_metadata?: Record<string, unknown> }) {
  return {
    userId: user.id,
    email: user.email,
    fullName:
      typeof user.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name
        : undefined,
  };
}

export async function GET() {
  const auth = await requireAuthenticatedUser("learning_pathway:read");
  if (auth.errorResponse) return auth.errorResponse;

  return NextResponse.json(await getLearningPathway(toSeed(auth.user)));
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAuthenticatedUser("learning_pathway:write");
  if (auth.errorResponse) return auth.errorResponse;

  const parsed = await parseJsonBody(request, toggleLearningModuleSchema);
  if (parsed.errorResponse) return parsed.errorResponse;

  if (!isKnownModuleId(parsed.data.moduleId)) {
    return NextResponse.json(
      { error: "Unknown learning module ID." },
      { status: 404 }
    );
  }

  const updated = await toggleLearningModule(
    toSeed(auth.user),
    parsed.data.moduleId,
    parsed.data.completed
  );
  return NextResponse.json(updated);
}
