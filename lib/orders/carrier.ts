// Detect the shipping carrier from a tracking URL, so the order pages can show
// the carrier's logo next to the "Track your shipment" link. Pure functions,
// mirroring lib/orders/status.ts — co-located test in carrier.test.ts.

export type CarrierId = "usps" | "ups" | "fedex" | "dhl" | "other";

export type Carrier = {
  id: CarrierId;
  // Display name, or null for an unrecognised carrier (the button then shows a
  // generic glyph and no carrier label).
  name: string | null;
  // The brand's root domain, used to load its favicon as the logo. null when
  // unrecognised.
  faviconDomain: string | null;
};

// Known carriers, matched by whether the URL hostname ends with one of their
// domains (so subdomains like tools.usps.com or www.fedex.com still match).
const KNOWN: ReadonlyArray<{
  id: Exclude<CarrierId, "other">;
  name: string;
  faviconDomain: string;
  domains: string[];
}> = [
  { id: "usps", name: "USPS", faviconDomain: "usps.com", domains: ["usps.com"] },
  { id: "ups", name: "UPS", faviconDomain: "ups.com", domains: ["ups.com"] },
  { id: "fedex", name: "FedEx", faviconDomain: "fedex.com", domains: ["fedex.com"] },
  { id: "dhl", name: "DHL", faviconDomain: "dhl.com", domains: ["dhl.com", "dhl.de"] },
];

const OTHER: Carrier = { id: "other", name: null, faviconDomain: null };

// Whether `hostname` is `domain` or a subdomain of it.
function hostMatches(hostname: string, domain: string): boolean {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

// Identify the carrier behind a tracking URL. Unparseable input or an unknown
// host both yield the "other" carrier, so callers never have to guard.
export function detectCarrier(trackingUrl: string): Carrier {
  let hostname: string;
  try {
    hostname = new URL(trackingUrl).hostname.toLowerCase();
  } catch {
    return OTHER;
  }
  const match = KNOWN.find((c) =>
    c.domains.some((d) => hostMatches(hostname, d))
  );
  return match
    ? { id: match.id, name: match.name, faviconDomain: match.faviconDomain }
    : OTHER;
}

// URL of a domain's favicon, used as the carrier logo. Uses a public favicon
// service so the brand's own mark is shown without bundling trademarked artwork.
export function carrierFaviconUrl(domain: string): string {
  return `https://www.google.com/s2/favicons?sz=64&domain=${domain}`;
}
