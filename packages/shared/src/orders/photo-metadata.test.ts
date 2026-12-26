import { describe, expect, it } from "vitest";
import {
  buildPhotoMetadata,
  readPhotoMetadata,
  type ItemPhoto,
} from "./photo-metadata";

const blobOrigin = "https://store.public.blob.vercel-storage.com";

describe("buildPhotoMetadata", () => {
  it("encodes url and name keyed by line index", () => {
    const meta = buildPhotoMetadata([
      { photo: "buddy.png", photoUrl: `${blobOrigin}/a.png` },
      { photo: "luna.jpg", photoUrl: `${blobOrigin}/b.jpg` },
    ]);
    expect(meta).toEqual({
      photo_url_0: `${blobOrigin}/a.png`,
      photo_name_0: "buddy.png",
      photo_url_1: `${blobOrigin}/b.jpg`,
      photo_name_1: "luna.jpg",
    });
  });

  it("omits keys for lines without a photo", () => {
    const meta = buildPhotoMetadata([
      {},
      { photoUrl: `${blobOrigin}/b.jpg` },
    ]);
    expect(meta).toEqual({ photo_url_1: `${blobOrigin}/b.jpg` });
  });

  it("drops values that exceed Stripe's 500-char limit", () => {
    const meta = buildPhotoMetadata([
      { photoUrl: `${blobOrigin}/${"x".repeat(600)}` },
    ]);
    expect(meta).toEqual({});
  });

  it("drops non-Blob photo URLs while keeping the photo name", () => {
    const meta = buildPhotoMetadata([
      { photo: "buddy.png", photoUrl: "https://example.com/a.png" },
      { photoUrl: "http://store.public.blob.vercel-storage.com/b.jpg" },
      { photoUrl: "https://store.public.blob.vercel-storage.com.evil.com/c.jpg" },
      { photoUrl: "javascript:alert(1)" },
    ]);
    expect(meta).toEqual({ photo_name_0: "buddy.png" });
  });

  it("caps the number of keys at Stripe's 50-key ceiling", () => {
    const items: ItemPhoto[] = Array.from({ length: 40 }, (_, i) => ({
      photo: `p${i}.png`,
      photoUrl: `${blobOrigin}/${i}.png`,
    }));
    const meta = buildPhotoMetadata(items);
    expect(Object.keys(meta).length).toBeLessThanOrEqual(50);
  });
});

describe("readPhotoMetadata", () => {
  it("round-trips what buildPhotoMetadata wrote", () => {
    const items: ItemPhoto[] = [
      { photo: "buddy.png", photoUrl: `${blobOrigin}/a.png` },
      { photo: "luna.jpg", photoUrl: `${blobOrigin}/b.jpg` },
    ];
    const meta = buildPhotoMetadata(items);
    expect(readPhotoMetadata(meta, 0)).toEqual(items[0]);
    expect(readPhotoMetadata(meta, 1)).toEqual(items[1]);
  });

  it("drops non-Blob photo URLs when decoding metadata", () => {
    expect(
      readPhotoMetadata(
        {
          photo_url_0: "https://example.com/tracker.png",
          photo_name_0: "buddy.png",
          photo_url_1: "https://store.public.blob.vercel-storage.com.evil.com/x.png",
          photo_url_2: "javascript:alert(1)",
        },
        0
      )
    ).toEqual({ photo: "buddy.png" });
    expect(
      readPhotoMetadata(
        {
          photo_url_1: "https://store.public.blob.vercel-storage.com.evil.com/x.png",
        },
        1
      )
    ).toEqual({});
    expect(
      readPhotoMetadata({ photo_url_2: "javascript:alert(1)" }, 2)
    ).toEqual({});
  });

  it("returns an empty object for a line with no stored photo", () => {
    expect(
      readPhotoMetadata({ photo_url_0: `${blobOrigin}/a.png` }, 5)
    ).toEqual({});
  });

  it("tolerates missing metadata", () => {
    expect(readPhotoMetadata(null, 0)).toEqual({});
    expect(readPhotoMetadata(undefined, 0)).toEqual({});
  });
});
