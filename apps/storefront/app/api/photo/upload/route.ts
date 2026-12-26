import { NextResponse } from "next/server";
import { checkBotId } from "botid/server";
import {
  handleUpload,
  type HandleUploadBody,
} from "@vercel/blob/client";
import {
  ALLOWED_PHOTO_TYPES,
  MAX_PHOTO_BYTES,
  isBlobConfigured,
} from "@tailtelier/shared/storage";

// Only allow flat filenames under the two storefront upload prefixes so a
// caller cannot mint tokens for arbitrary Blob paths or dot-segment traversals.
const ALLOWED_UPLOAD_PATHNAME =
  /^(?:pet-photos|conversation-photos)\/([a-zA-Z0-9._-]+)$/;

// Cap minted client upload tokens to 5 minutes instead of the SDK's 1-hour
// default so a leaked token has a minimal window of usability.
const UPLOAD_TOKEN_TTL_MS = 5 * 60 * 1000;

class UploadForbiddenError extends Error {
  constructor(message = "Access denied.") {
    super(message);
    this.name = "UploadForbiddenError";
  }
}

function isAllowedUploadPathname(pathname: string): boolean {
  const match = ALLOWED_UPLOAD_PATHNAME.exec(pathname);
  if (!match) return false;
  const filename = match[1];
  return filename !== "." && filename !== "..";
}

/**
 * Token endpoint for client-direct uploads of the customer's pet photo to
 * Vercel Blob. The browser uploads straight to Blob (so multi-MB photos skip
 * the serverless request-body limit); this handler only mints a short-lived,
 * scoped upload token and — once Vercel calls back — could record completion.
 *
 * Storage is optional: with no Blob store connected we return 503 and the
 * upload UI degrades to recording just the file name.
 */
export async function POST(request: Request): Promise<NextResponse> {
  if (!isBlobConfigured()) {
    return NextResponse.json(
      { error: "Photo storage is not configured." },
      { status: 503 }
    );
  }

  let parsed: unknown;
  try {
    parsed = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    );
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    );
  }
  const body = parsed as HandleUploadBody;

  try {
    const result = await handleUpload({
      body,
      request,
      // BotID runs inside `onBeforeGenerateToken` rather than before
      // `handleUpload` so Vercel Blob's signed `blob.upload-completed`
      // server-to-server webhook is not falsely rejected as a bot.
      onBeforeGenerateToken: async (pathname) => {
        const { isBot } = await checkBotId();
        if (isBot) {
          throw new UploadForbiddenError("Access denied.");
        }

        if (!isAllowedUploadPathname(pathname)) {
          throw new Error("Invalid upload pathname.");
        }

        return {
          allowedContentTypes: [...ALLOWED_PHOTO_TYPES],
          maximumSizeInBytes: MAX_PHOTO_BYTES,
          // A fresh random suffix guarantees uploads never overwrite each other,
          // even if two customers pick files with the same name.
          addRandomSuffix: true,
          allowOverwrite: false,
          validUntil: Date.now() + UPLOAD_TOKEN_TTL_MS,
        };
      },
      // Fired by Vercel after the upload finishes. It can't reach localhost
      // without a tunnel, so treat it as best-effort; the URL is also captured
      // client-side and carried through checkout.
      onUploadCompleted: async () => {},
    });

    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof UploadForbiddenError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
