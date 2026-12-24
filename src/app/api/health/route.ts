import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    service: "NEXTOR",
    status: "online",
    timestamp: new Date().toISOString(),
  });
}
