import { z } from "zod";

/**
 * Shared validation for posting a conversation message. Used by both the
 * customer router (`orders.sendMessage`) and the studio router
 * (`admin.sendMessage`) so the two sides of the thread enforce identical rules,
 * and exported so the rules can be unit-tested directly (mirroring
 * `trackingUrlSchema` in the admin router).
 */

// A photo attachment's public URL. Restricted to https because it is rendered
// as an <img src> and a link href on both the customer and studio pages — so it
// can only ever be a web image, never a javascript:/data: payload. Vercel Blob
// always hands back https URLs.
export const messagePhotoUrlSchema = z.url({
  protocol: /^https$/,
  error: "Invalid photo URL.",
});

// A message must carry text, a photo, or both; a wholly empty message is
// rejected. The body is trimmed (and may end up empty for a photo-only
// message), and the file name is length-capped to a sane maximum.
export const sendMessageInput = z
  .object({
    id: z.string().min(1),
    body: z
      .string()
      .transform((s) => s.trim())
      .pipe(z.string().max(2000, "Message is too long."))
      .optional()
      .default(""),
    photoUrl: messagePhotoUrlSchema.optional(),
    photo: z.string().max(255).optional(),
  })
  .refine((v) => v.body.length > 0 || Boolean(v.photoUrl), {
    message: "Message cannot be empty.",
    path: ["body"],
  });

export type SendMessageInput = z.infer<typeof sendMessageInput>;
