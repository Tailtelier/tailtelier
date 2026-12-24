import { sharedEnv as env } from "./env";

/**
 * Photo storage (Vercel Blob) is optional, like every other external service.
 * The customer's uploaded pet photo is stored in Blob so the studio can
 * retrieve the actual image when crafting the piece; when no store is
 * connected the app falls back to recording only the file name.
 *
 * This module is the single place that decides whether storage is available,
 * so route handlers and the upload UI stay in sync.
 */

// Pet photos are small after the client downscales the preview, but originals
// can be a few MB. Cap uploads so a stray huge file can't be stored.
export const MAX_PHOTO_BYTES = 12 * 1024 * 1024; // 12 MB

// Image types we accept for the engraving source photo.
export const ALLOWED_PHOTO_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
] as const;

// The folder uploads land in within the Blob store.
export const PHOTO_PATH_PREFIX = "pet-photos";

/** Whether a Vercel Blob store is configured (token present). */
export function isBlobConfigured(): boolean {
  return Boolean(env.BLOB_READ_WRITE_TOKEN);
}
