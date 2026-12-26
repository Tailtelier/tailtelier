import { describe, expect, it } from "vitest";
import { toMessageDto } from "./messages";
import type { OrderMessage } from "./schema";

function makeMessage(overrides: Partial<OrderMessage> = {}): OrderMessage {
  return {
    id: "msg-1",
    orderId: "order-1",
    sender: "customer",
    body: "Hello",
    photoUrl: null,
    photo: null,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    ...overrides,
  };
}

describe("toMessageDto", () => {
  it("keeps a valid Vercel Blob photoUrl", () => {
    const url = "https://store.public.blob.vercel-storage.com/pet.jpg";
    expect(
      toMessageDto(makeMessage({ photoUrl: url, photo: "pet.jpg" }))
    ).toEqual({
      id: "msg-1",
      sender: "customer",
      body: "Hello",
      photoUrl: url,
      photo: "pet.jpg",
    });
  });

  it.each([
    "https://example.com/tracker.jpg",
    "http://store.public.blob.vercel-storage.com/pet.jpg",
    "https://store.public.blob.vercel-storage.com.evil.com/pet.jpg",
    "javascript:alert(1)",
  ])("drops a non-Blob or unsafe photoUrl (%s)", (photoUrl) => {
    const dto = toMessageDto(makeMessage({ photoUrl, photo: "pet.jpg" }));
    expect(dto.photoUrl).toBeUndefined();
    expect(dto.photo).toBe("pet.jpg");
  });
});
