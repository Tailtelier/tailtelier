import { describe, it, expect } from "vitest";
import { isBlobPhotoUrl, safeBlobPhotoUrl, safeHttpUrl } from "./safe-url";

describe("safeHttpUrl", () => {
  it("passes through http and https URLs", () => {
    expect(safeHttpUrl("https://example.com/a.png")).toBe(
      "https://example.com/a.png"
    );
    expect(safeHttpUrl("http://example.com/a.png")).toBe(
      "http://example.com/a.png"
    );
  });

  it("rejects dangerous schemes", () => {
    expect(safeHttpUrl("javascript:alert(document.cookie)")).toBeNull();
    expect(safeHttpUrl("JavaScript:alert(1)")).toBeNull();
    expect(safeHttpUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(safeHttpUrl("vbscript:msgbox(1)")).toBeNull();
  });

  it("rejects unparseable or empty values", () => {
    expect(safeHttpUrl("not a url")).toBeNull();
    expect(safeHttpUrl("")).toBeNull();
    expect(safeHttpUrl(null)).toBeNull();
    expect(safeHttpUrl(undefined)).toBeNull();
  });
});

describe("isBlobPhotoUrl / safeBlobPhotoUrl", () => {
  const validUrls = [
    "https://store.public.blob.vercel-storage.com/pet.jpg",
    "https://a.public.blob.vercel-storage.com/x.png",
    "https://my-store-123.public.blob.vercel-storage.com/order-photos/buddy.webp",
    "https://STORE.Public.Blob.Vercel-Storage.COM/pet.jpg",
    "https://store.public.blob.vercel-storage.com:443/pet.jpg",
    "https://store.public.blob.vercel-storage.com/conversation-photos/order-1/photo.png?download=1#top",
  ];

  it.each(validUrls)("accepts valid Vercel Blob URL: %s", (url) => {
    expect(isBlobPhotoUrl(url)).toBe(true);
    expect(safeBlobPhotoUrl(url)).toBe(url);
  });

  const rejectedUrls = [
    // Non-HTTPS schemes
    "http://store.public.blob.vercel-storage.com/pet.jpg",
    "javascript:alert(document.cookie)",
    "JavaScript:alert(1)",
    "data:image/png;base64,iVBORw0KGgo=",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
    // Arbitrary external HTTPS hosts
    "https://example.com/pet.jpg",
    "https://blob.example/pet.jpg",
    // Bare apex / missing store subdomain
    "https://public.blob.vercel-storage.com/pet.jpg",
    "https://blob.vercel-storage.com/pet.jpg",
    // Suffix spoofing
    "https://store.public.blob.vercel-storage.com.evil.com/pet.jpg",
    "https://store.public.blob.vercel-storage.com-evil.com/pet.jpg",
    // Prefix spoofing
    "https://evil-public.blob.vercel-storage.com/pet.jpg",
    // Multi-level subdomains
    "https://a.b.public.blob.vercel-storage.com/pet.jpg",
    // Leading / trailing hyphen store labels
    "https://-store.public.blob.vercel-storage.com/pet.jpg",
    "https://store-.public.blob.vercel-storage.com/pet.jpg",
    "https://-.public.blob.vercel-storage.com/pet.jpg",
    // Embedded credentials / userinfo
    "https://user:pass@store.public.blob.vercel-storage.com/pet.jpg",
    "https://user@store.public.blob.vercel-storage.com/pet.jpg",
    "https://:pass@store.public.blob.vercel-storage.com/pet.jpg",
    // Non-default ports
    "https://store.public.blob.vercel-storage.com:8443/pet.jpg",
    "https://store.public.blob.vercel-storage.com:80/pet.jpg",
    // Path / query spoofing
    "https://evil.com/store.public.blob.vercel-storage.com/pet.jpg",
    "https://evil.com/?u=https://store.public.blob.vercel-storage.com/pet.jpg",
    // Bare root (no object path)
    "https://store.public.blob.vercel-storage.com",
    "https://store.public.blob.vercel-storage.com/",
    "https://store.public.blob.vercel-storage.com/?x=1",
    // Malformed / empty
    "not a url",
    "",
  ];

  it.each(rejectedUrls)("rejects untrusted or invalid URL: %s", (url) => {
    expect(isBlobPhotoUrl(url)).toBe(false);
    expect(safeBlobPhotoUrl(url)).toBeNull();
  });

  it("returns null for null and undefined in safeBlobPhotoUrl", () => {
    expect(safeBlobPhotoUrl(null)).toBeNull();
    expect(safeBlobPhotoUrl(undefined)).toBeNull();
  });
});
