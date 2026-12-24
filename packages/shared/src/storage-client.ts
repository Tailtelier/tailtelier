"use client";

import { upload } from "@vercel/blob/client";

/**
 * Browser-side helper for the client-direct photo upload flow: the browser
 * talks straight to Vercel Blob (so multi-MB photos skip the serverless
 * request-body limit) and our `/api/photo/upload` route only mints a scoped,
 * short-lived token. Shared by every place a customer or the studio attaches a
 * photo — the product buy form and the order conversation — so they stay in
 * sync on path layout and failure behaviour.
 *
 * Returns the public Blob URL, or null when storage is disabled or the upload
 * fails; callers degrade gracefully (recording just the file name, or skipping
 * the attachment) rather than treating a missing URL as an error.
 */
export async function uploadPhoto(
  file: File,
  prefix: string
): Promise<string | null> {
  try {
    // Sanitise the name to a safe Blob path segment; the upload route adds a
    // random suffix so collisions never overwrite an existing object.
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_") || "photo";
    const result = await upload(`${prefix}/${safeName}`, file, {
      access: "public",
      handleUploadUrl: "/api/photo/upload",
      contentType: file.type || undefined,
    });
    return result.url;
  } catch {
    return null;
  }
}
