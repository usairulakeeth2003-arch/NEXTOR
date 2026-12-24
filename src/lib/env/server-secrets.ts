import "server-only";

function assertServerContext() {
  if (typeof window !== "undefined") {
    throw new Error("Server secrets cannot be accessed in browser code.");
  }
}

export function isGeminiConfigured(): boolean {
  assertServerContext();
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && !key.includes("your-gemini-api-key"));
}

export function getGeminiApiKey(): string {
  assertServerContext();

  if (process.env.NEXT_PUBLIC_GEMINI_API_KEY) {
    throw new Error(
      "Security misconfiguration: NEXT_PUBLIC_GEMINI_API_KEY must never be used. Store the key in server-only GEMINI_API_KEY."
    );
  }

  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key.includes("your-gemini-api-key")) {
    throw new Error(
      "GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY to .env.local."
    );
  }

  return key;
}

export function getGeminiModel(): string {
  assertServerContext();
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  if (!/^[a-zA-Z0-9._-]+$/.test(model)) {
    return "gemini-2.5-flash";
  }
  return model;
}
