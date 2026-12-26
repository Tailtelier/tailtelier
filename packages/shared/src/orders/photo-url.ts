import { z } from "zod";
import { isBlobPhotoUrl } from "../safe-url";

// Shared Zod schema for customer/studio uploaded photo URLs. Restricts values
// to HTTPS object URLs on Vercel Blob's public host
// (`*.public.blob.vercel-storage.com`), blocking dangerous schemes as well as
// arbitrary third-party origins at every edge input (checkout items and
// conversation messages).
export const blobPhotoUrlSchema = z
  .string()
  .refine(isBlobPhotoUrl, "Invalid photo URL.");
