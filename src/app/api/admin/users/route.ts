import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";
import { createClient } from "@/lib/supabase/server";


export async function GET() {
  try {
    const auth = await requireAuthenticatedUser();

    if (auth.errorResponse) {
      return auth.errorResponse;
    }

    if (auth.role !== "admin") {
      return NextResponse.json(
        { error: "Administrator access required." },
        { status: 403 }
      );
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("profiles")
      .select(`
        id,
        full_name,
        email,
        role,
        location,
        current_role,
        target_role,
        years_experience,
        updated_at
      `)
      .order("updated_at", { ascending: false });

    if (error) {
      console.error("Supabase users query error:", error);

      return NextResponse.json(
        { error: "Unable to retrieve registered users." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      users: data ?? [],
      totalUsers: data?.length ?? 0,
    });
  } catch (error) {
    console.error("Users API error:", error);

    return NextResponse.json(
      { error: "An unexpected server error occurred." },
      { status: 500 }
    );
  }
}
