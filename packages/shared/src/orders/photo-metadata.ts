/**
 * The customer's uploaded photo (its Blob URL and original file name) has to
 * survive the round trip through Stripe Checkout: we set it when creating the
 * session and read it back in the webhook, where the order is persisted.
 *
 * Stripe doesn't echo our `price_data.product_data` fields back as structured
 * data on retrieved line items, so we instead stash a small per-line map in the
 * Checkout Session's `metadata` (which IS returned verbatim) and re-associate
 * it with each line by its index. These helpers are pure so the encode/decode
 * round trip can be unit-tested without touching Stripe.
 *
 * Stripe metadata limits we respect: at most 50 keys, each key ≤ 40 chars and
 * each value ≤ 500 chars.
 */

import { safeBlobPhotoUrl } from "../safe-url";

export type ItemPhoto = {
  /** Original uploaded file name, e.g. "buddy.png". */
  photo?: string;
  /** Public Blob URL of the stored photo. */
  photoUrl?: string;
};

const MAX_KEYS = 50;
const MAX_VALUE_LEN = 500;

const urlKey = (i: number) => `photo_url_${i}`;
const nameKey = (i: number) => `photo_name_${i}`;

/**
 * Encode per-line photo info into a flat metadata record keyed by line index.
 * Non-Blob photo URLs, values that would exceed Stripe's length limit, and any
 * keys past the 50-key ceiling are dropped rather than risking a rejected
 * session or persisting untrusted URLs — the photo is a best-effort attachment,
 * never a reason checkout fails.
 */
export function buildPhotoMetadata(
  items: ItemPhoto[],
  // Callers that add their own metadata keys pass a lower ceiling so the
  // combined record stays within Stripe's 50-key limit.
  maxKeys: number = MAX_KEYS
): Record<string, string> {
  const out: Record<string, string> = {};
  items.forEach((item, i) => {
    const url = safeBlobPhotoUrl(item.photoUrl);
    if (url && url.length <= MAX_VALUE_LEN) {
      out[urlKey(i)] = url;
    }
    if (item.photo && item.photo.length <= MAX_VALUE_LEN) {
      out[nameKey(i)] = item.photo;
    }
  });

  // Enforce the key ceiling deterministically (lowest line indexes win).
  const keys = Object.keys(out);
  if (keys.length <= maxKeys) return out;
  const trimmed: Record<string, string> = {};
  for (const key of keys.sort().slice(0, maxKeys)) trimmed[key] = out[key];
  return trimmed;
}

/**
 * Read the photo for a given line index back out of a Checkout Session's
 * metadata. Drops non-Blob photo URLs and returns an empty object when nothing
 * valid was stored for that line.
 */
export function readPhotoMetadata(
  metadata: Record<string, string> | null | undefined,
  index: number
): ItemPhoto {
  if (!metadata) return {};
  const result: ItemPhoto = {};
  const url = safeBlobPhotoUrl(metadata[urlKey(index)]);
  const name = metadata[nameKey(index)];
  if (url) result.photoUrl = url;
  if (name) result.photo = name;
  return result;
}
