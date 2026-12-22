import { describe, expect, it } from "vitest";
import {
  buildPhotoMetadata,
  readPhotoMetadata,
  type ItemPhoto,
} from "./photo-metadata";

describe("buildPhotoMetadata", () => {
  it("encodes url and name keyed by line index", () => {
    const meta = buildPhotoMetadata([
      { photo: "buddy.png", photoUrl: "https://blob.test/a.png" },
      { photo: "luna.jpg", photoUrl: "https://blob.test/b.jpg" },
    ]);
    expect(meta).toEqual({
      photo_url_0: "https://blob.test/a.png",
      photo_name_0: "buddy.png",
      photo_url_1: "https://blob.test/b.jpg",
      photo_name_1: "luna.jpg",
    });
  });

  it("omits keys for lines without a photo", () => {
    const meta = buildPhotoMetadata([
      {},
      { photoUrl: "https://blob.test/b.jpg" },
    ]);
    expect(meta).toEqual({ photo_url_1: "https://blob.test/b.jpg" });
  });

  it("drops values that exceed Stripe's 500-char limit", () => {
    const meta = buildPhotoMetadata([
      { photoUrl: `https://blob.test/${"x".repeat(600)}` },
    ]);
    expect(meta).toEqual({});
  });

  it("caps the number of keys at Stripe's 50-key ceiling", () => {
    const items: ItemPhoto[] = Array.from({ length: 40 }, (_, i) => ({
      photo: `p${i}.png`,
      photoUrl: `https://blob.test/${i}.png`,
    }));
    const meta = buildPhotoMetadata(items);
    expect(Object.keys(meta).length).toBeLessThanOrEqual(50);
  });
});

describe("readPhotoMetadata", () => {
  it("round-trips what buildPhotoMetadata wrote", () => {
    const items: ItemPhoto[] = [
      { photo: "buddy.png", photoUrl: "https://blob.test/a.png" },
      { photo: "luna.jpg", photoUrl: "https://blob.test/b.jpg" },
    ];
    const meta = buildPhotoMetadata(items);
    expect(readPhotoMetadata(meta, 0)).toEqual(items[0]);
    expect(readPhotoMetadata(meta, 1)).toEqual(items[1]);
  });

  it("returns an empty object for a line with no stored photo", () => {
    expect(readPhotoMetadata({ photo_url_0: "x" }, 5)).toEqual({});
  });

  it("tolerates missing metadata", () => {
    expect(readPhotoMetadata(null, 0)).toEqual({});
    expect(readPhotoMetadata(undefined, 0)).toEqual({});
  });
});
