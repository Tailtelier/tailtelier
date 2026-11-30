import { NextResponse } from "next/server";
import {
  handleUpload,
  type HandleUploadBody,
} from "@vercel/blob/client";
import {
  ALLOWED_PHOTO_TYPES,
  MAX_PHOTO_BYTES,
  isBlobConfigured,
} from "@/lib/storage";

/**
 * Token endpoint for client-direct uploads of the customer's pet photo to
 * Vercel Blob. The browser uploads straight to Blob (so multi-MB photos skip
 * the serverless request-body limit); this handler only mints a short-lived,
 * scoped upload token. The resulting Blob URL is captured client-side and
 * carried through checkout, so nothing needs to happen here after the upload.
 *
 * Deliberately no `onUploadCompleted`: passing one makes Vercel Blob POST an
 * upload-completed webhook back to this route. On preview deployments that
 * webhook targets the branch URL, which Deployment Protection answers with a
 * 401 (Blob's server can't send a bypass header or cookie). The only way to
 * get it through is the automation bypass secret in the callback URL, but the
 * callback URL is embedded in the client token we return to the browser,
 * which would leak the secret to every visitor who uploads. If a completion
 * hook is ever needed, solve that first.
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
    });

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
