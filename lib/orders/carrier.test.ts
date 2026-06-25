import { describe, it, expect } from "vitest";
import { carrierFaviconUrl, detectCarrier } from "@/lib/orders/carrier";

describe("detectCarrier", () => {
  it.each([
    ["https://tools.usps.com/go/TrackConfirmAction?tLabels=940", "usps", "USPS"],
    ["https://www.ups.com/track?tracknum=1Z999AA10123456784", "ups", "UPS"],
    ["https://www.fedex.com/fedextrack/?trknbr=123456789012", "fedex", "FedEx"],
    ["https://www.dhl.com/us-en/home/tracking.html?tracking-id=123", "dhl", "DHL"],
    ["https://www.dhl.de/de/privatkunden.html?piececode=123", "dhl", "DHL"],
  ])("identifies a known carrier from %s", (url, id, name) => {
    const carrier = detectCarrier(url);
    expect(carrier.id).toBe(id);
    expect(carrier.name).toBe(name);
    expect(carrier.faviconDomain).not.toBeNull();
  });

  it("matches the bare apex domain, not just subdomains", () => {
    expect(detectCarrier("https://ups.com/track").id).toBe("ups");
  });

  it.each([
    "https://track.example.com/abc",
    "https://my-courier.io/parcel/42",
  ])("returns 'other' for an unknown carrier (%s)", (url) => {
    const carrier = detectCarrier(url);
    expect(carrier).toEqual({ id: "other", name: null, faviconDomain: null });
  });

  it.each(["", "not a url", "usps.com/track"])(
    "returns 'other' for malformed input (%s)",
    (url) => {
      expect(detectCarrier(url).id).toBe("other");
    }
  );

  it("does not match a look-alike domain", () => {
    expect(detectCarrier("https://notusps.com/track").id).toBe("other");
  });
});

describe("carrierFaviconUrl", () => {
  it("builds a favicon URL for a domain", () => {
    expect(carrierFaviconUrl("ups.com")).toContain("domain=ups.com");
  });
});
