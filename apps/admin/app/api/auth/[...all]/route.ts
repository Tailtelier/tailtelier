import { NextResponse } from "next/server";
import { toNextJsHandler } from "better-auth/next-js";
import { getAuthOrNull } from "@/lib/auth";
import { applyAdminResponseHeaders } from "@/lib/security-headers";

function withAdminHeaders(response: Response): Response {
  try {
    return applyAdminResponseHeaders(response);
  } catch {
    // Redirect responses created via `Response.redirect()` have immutable
    // headers; clone into a mutable Response while preserving status and
    // Set-Cookie headers.
    const headers = new Headers(response.headers);
    const cloned = new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
    return applyAdminResponseHeaders(cloned);
  }
}

function unconfiguredResponse(): NextResponse {
  return applyAdminResponseHeaders(
    NextResponse.json(
      { error: "Admin authentication is not configured." },
      { status: 503 }
    )
  );
}

// Lazily delegate to Better Auth's Next.js route handler so builds and boots
// without `DATABASE_URL` or `BETTER_AUTH_SECRET` succeed and fail closed with
// HTTP 503 when invoked.
async function handleAuthRequest(
  method: "GET" | "POST",
  request: Request
): Promise<Response> {
  const auth = getAuthOrNull();
  if (!auth) {
    return unconfiguredResponse();
  }
  const handlers = toNextJsHandler(auth);
  return withAdminHeaders(await handlers[method](request));
}

export async function GET(request: Request): Promise<Response> {
  return handleAuthRequest("GET", request);
}

export async function POST(request: Request): Promise<Response> {
  return handleAuthRequest("POST", request);
}
