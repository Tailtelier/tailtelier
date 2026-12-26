import { NextResponse } from "next/server";
import {
  handleUpload,
  type HandleUploadBody,
} from "@vercel/blob/client";
import {
  ALLOWED_PHOTO_TYPES,
  MAX_PHOTO_BYTES,
  isBlobConfigured,
} from "@tailtelier/shared/storage";
import { env } from "@/lib/env";
import { ADMIN_COOKIE, readCookie, verifyAdminSession } from "@/lib/auth";

// Conversation photos uploaded from the studio admin portal must land directly
// under `conversation-photos/<filename>` with no nested segments or traversal.
const ALLOWED_UPLOAD_PATHNAME = /^conversation-photos\/([a-zA-Z0-9._-]+)$/;

// Short-lived upload token window (5 minutes).
const UPLOAD_TOKEN_TTL_MS = 5 * 60 * 1000;

class UploadAuthError extends Error {
  constructor(message = "Admin sign-in required.") {
    super(message);
    this.name = "UploadAuthError";
  }
}

function isAllowedUploadPathname(pathname: string): boolean {
  if (typeof pathname !== "string") return false;
  const match = ALLOWED_UPLOAD_PATHNAME.exec(pathname);
  if (!match) return false;
  const filename = match[1];
  return filename !== "." && filename !== "..";
}

/**
 * Authenticated token endpoint for client-direct uploads of studio conversation
 * photos (e.g. design proofs) to Vercel Blob. Verifies the admin session before
 * minting an upload token; Vercel's completion webhook skips token generation
 * and is verified internally by `handleUpload`.
 */
export async function POST(request: Request): Promise<NextResponse> {
  if (!isBlobConfigured()) {
    return NextResponse.json(
      { error: "Photo storage is not configured." },
      { status: 503 }
    );
  }

  let body: HandleUploadBody;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 }
      );
    }
    body = parsed as HandleUploadBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    );
  }

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const password = env.ADMIN_PASSWORD;
        const token = readCookie(request.headers.get("cookie"), ADMIN_COOKIE);
        const ok =
          !!password && (await verifyAdminSession(token, password, Date.now()));
        if (!ok) {
          throw new UploadAuthError();
        }
        if (!isAllowedUploadPathname(pathname)) {
          throw new Error("Invalid upload pathname.");
        }
        return {
          allowedContentTypes: [...ALLOWED_PHOTO_TYPES],
          maximumSizeInBytes: MAX_PHOTO_BYTES,
          addRandomSuffix: true,
          allowOverwrite: false,
          validUntil: Date.now() + UPLOAD_TOKEN_TTL_MS,
        };
      },
      onUploadCompleted: async () => {},
    });

    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof UploadAuthError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
