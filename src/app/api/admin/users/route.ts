import { connection, NextResponse } from "next/server";
import { getAdminOverview } from "@/lib/nextor-service";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";
import { createClient } from "@/lib/supabase/server";

interface ProfileDbRow {
  id: string;
  full_name: string | null;
  email: string | null;
  role: string | null;
  status?: string | null;
  location: string | null;
  current_role: string | null;
  target_role: string | null;
  years_experience: number | null;
  updated_at: string | null;
}

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    Boolean(error.message?.includes("Could not find the table"))
  );
}

function isMissingColumnError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "42703" || Boolean(error.message?.includes("column"));
}

export async function GET() {
  await connection();

  const auth = await requireAuthenticatedUser("admin:overview:read");
  if (auth.errorResponse) {
    return auth.errorResponse;
  }

  try {
    const supabase = await createClient();

    let { data, error } = await supabase
      .from("profiles")
      .select(
        "id, full_name, email, role, status, location, current_role, target_role, years_experience, updated_at"
      )
      .order("updated_at", { ascending: false })
      .returns<ProfileDbRow[]>();

    // Support databases created before the `status` column migration was applied
    if (error && isMissingColumnError(error)) {
      const retry = await supabase
        .from("profiles")
        .select(
          "id, full_name, email, role, location, current_role, target_role, years_experience, updated_at"
        )
        .order("updated_at", { ascending: false })
        .returns<ProfileDbRow[]>();
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      if (isMissingTableError(error)) {
        const overview = await getAdminOverview();
        const fallbackUsers: ProfileDbRow[] = overview.workspaces.map((ws) => {
          const effectiveRole = ws.userId === auth.user.id ? auth.role : "user";
          return {
            id: ws.userId,
            full_name: effectiveRole === "admin" ? "Admin" : ws.fullName,
            email: ws.email,
            role: effectiveRole,
            status: "active",
            location: null,
            current_role: null,
            target_role: ws.targetRole,
            years_experience: null,
            updated_at: ws.updatedAt,
          };
        });

        if (!fallbackUsers.some((u) => u.id === auth.user.id)) {
          fallbackUsers.unshift({
            id: auth.user.id,
            full_name: auth.role === "admin" ? "Admin" : (
              typeof auth.user.user_metadata?.full_name === "string"
                ? auth.user.user_metadata.full_name
                : auth.user.email ?? "User"
            ),
            email: auth.user.email ?? null,
            role: auth.role,
            status: "active",
            location: null,
            current_role: null,
            target_role: null,
            years_experience: null,
            updated_at: new Date().toISOString(),
          });
        }

        return NextResponse.json(
          {
            source: "memory",
            users: fallbackUsers,
            totalUsers: fallbackUsers.length,
          },
          { headers: { "Cache-Control": "no-store" } }
        );
      }

      console.error("Supabase users query error:", error);
      return NextResponse.json(
        { error: "Unable to retrieve registered users." },
        { status: 500 }
      );
    }

    const users = (data ?? []).map((row) => {
      const effectiveRole =
        row.id === auth.user.id && auth.role === "admin"
          ? "admin"
          : row.role ?? "user";
      return {
        ...row,
        role: effectiveRole,
        full_name: effectiveRole === "admin" ? "Admin" : row.full_name,
        status: row.status ?? "active",
      };
    });

    return NextResponse.json(
      {
        source: "supabase",
        users,
        totalUsers: users.length,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Users API error:", error);
    return NextResponse.json(
      { error: "An unexpected server error occurred." },
      { status: 500 }
    );
  }
}
