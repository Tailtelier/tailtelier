import { describe, it, expect } from "vitest";
import { messagePhotoUrlSchema, sendMessageInput } from "./message-input";

const id = "order-1";
const blobUrl = "https://store.public.blob.vercel-storage.com/pet.jpg";

describe("sendMessageInput", () => {
  it("accepts a text-only message and trims the body", () => {
    const parsed = sendMessageInput.safeParse({ id, body: "  hello  " });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.body).toBe("hello");
      expect(parsed.data.photoUrl).toBeUndefined();
    }
  });

  it("accepts a photo-only message (empty body)", () => {
    const parsed = sendMessageInput.safeParse({
      id,
      photoUrl: blobUrl,
      photo: "pet.jpg",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.body).toBe("");
  });

  it("accepts text and a photo together", () => {
    const parsed = sendMessageInput.safeParse({
      id,
      body: "here he is",
      photoUrl: blobUrl,
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects an entirely empty message (no text, no photo)", () => {
    expect(sendMessageInput.safeParse({ id, body: "   " }).success).toBe(false);
    expect(sendMessageInput.safeParse({ id }).success).toBe(false);
  });

  it.each([
    "javascript:alert(1)",
    "http://store.public.blob.vercel-storage.com/pet.jpg",
    "https://example.com/pet.jpg",
    "https://public.blob.vercel-storage.com/pet.jpg",
    "https://store.public.blob.vercel-storage.com.evil.com/pet.jpg",
    "https://evil-public.blob.vercel-storage.com/pet.jpg",
    "https://a.b.public.blob.vercel-storage.com/pet.jpg",
    "https://user:pass@store.public.blob.vercel-storage.com/pet.jpg",
    "https://store.public.blob.vercel-storage.com:8443/pet.jpg",
    "https://store.public.blob.vercel-storage.com/",
  ])("rejects a non-Blob or unsafe photo URL (%s)", (photoUrl) => {
    const result = sendMessageInput.safeParse({ id, photoUrl });
    expect(result.success).toBe(false);

    const direct = messagePhotoUrlSchema.safeParse(photoUrl);
    expect(direct.success).toBe(false);
    if (!direct.success) {
      expect(direct.error.issues[0]?.message).toBe("Invalid photo URL.");
    }
  });

  it("requires an order id", () => {
    expect(
      sendMessageInput.safeParse({ id: "", body: "hi" }).success
    ).toBe(false);
  });
});
