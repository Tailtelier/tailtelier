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

  const body = (await request.json()) as HandleUploadBody;

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => ({
        allowedContentTypes: [...ALLOWED_PHOTO_TYPES],
        maximumSizeInBytes: MAX_PHOTO_BYTES,
        // A fresh random suffix guarantees uploads never overwrite each other,
        // even if two customers pick files with the same name.
        addRandomSuffix: true,
      }),
      // Fired by Vercel after the upload finishes. It can't reach localhost
      // without a tunnel, so treat it as best-effort; the URL is also captured
      // client-side and carried through checkout.
      onUploadCompleted: async () => {},
    });

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
