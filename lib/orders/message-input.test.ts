import { describe, it, expect } from "vitest";
import { sendMessageInput } from "@/lib/orders/message-input";

const id = "order-1";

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
      photoUrl: "https://blob.example/pet.jpg",
      photo: "pet.jpg",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.body).toBe("");
  });

  it("accepts text and a photo together", () => {
    const parsed = sendMessageInput.safeParse({
      id,
      body: "here he is",
      photoUrl: "https://blob.example/pet.jpg",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects an entirely empty message (no text, no photo)", () => {
    expect(sendMessageInput.safeParse({ id, body: "   " }).success).toBe(false);
    expect(sendMessageInput.safeParse({ id }).success).toBe(false);
  });

  it("rejects a non-https photo URL", () => {
    expect(
      sendMessageInput.safeParse({
        id,
        photoUrl: "javascript:alert(1)",
      }).success
    ).toBe(false);
    expect(
      sendMessageInput.safeParse({
        id,
        photoUrl: "http://blob.example/pet.jpg",
      }).success
    ).toBe(false);
  });

  it("requires an order id", () => {
    expect(
      sendMessageInput.safeParse({ id: "", body: "hi" }).success
    ).toBe(false);
  });
});
