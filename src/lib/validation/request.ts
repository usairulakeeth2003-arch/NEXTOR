import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const MAX_JSON_BODY_BYTES = 64 * 1024; // 64 KB limit to guard against oversized payloads

export async function parseJsonBody<T>(
  request: NextRequest,
  schema: z.ZodType<T>
): Promise<{ data: T; errorResponse?: never } | { data?: never; errorResponse: NextResponse }> {
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader);
    if (!Number.isNaN(contentLength) && contentLength > MAX_JSON_BODY_BYTES) {
      return {
        errorResponse: NextResponse.json(
          { error: "Request payload exceeds maximum allowed size." },
          { status: 413 }
        ),
      };
    }
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return {
      errorResponse: NextResponse.json(
        { error: "Unable to read request body." },
        { status: 400 }
      ),
    };
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_JSON_BODY_BYTES) {
    return {
      errorResponse: NextResponse.json(
        { error: "Request payload exceeds maximum allowed size." },
        { status: 413 }
      ),
    };
  }

  let json: unknown;
  try {
    json = JSON.parse(rawText);
  } catch {
    return {
      errorResponse: NextResponse.json(
        { error: "Malformed JSON request body." },
        { status: 400 }
      ),
    };
  }

  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    const flattened = parsed.error.flatten();
    return {
      errorResponse: NextResponse.json(
        {
          error: "Validation failed.",
          details: flattened.fieldErrors,
          formErrors: flattened.formErrors,
        },
        { status: 400 }
      ),
    };
  }

  return { data: parsed.data };
}
