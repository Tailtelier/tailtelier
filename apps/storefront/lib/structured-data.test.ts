import { describe, it, expect } from "vitest";
import {
  breadcrumbSchema,
  faqSchema,
  organizationSchema,
  productSchema,
  websiteSchema,
} from "./structured-data";
import { products } from "./products";
import { FAQS } from "./faq";

// SITE_URL resolves to the production fallback when NEXT_PUBLIC_SITE_URL is
// unset (the test env), so these assertions can hard-code it.
const BASE = "https://tailtelier.com";

describe("organizationSchema / websiteSchema", () => {
  it("describes the Organization with an absolute logo and stable @id", () => {
    const org = organizationSchema();
    expect(org["@type"]).toBe("Organization");
    expect(org["@id"]).toBe(`${BASE}/#organization`);
    expect(org.url).toBe(BASE);
    expect(org.logo).toBe(`${BASE}/logo.png`);
  });

  it("links the WebSite back to the Organization as publisher", () => {
    const site = websiteSchema();
    expect(site["@type"]).toBe("WebSite");
    expect(site.url).toBe(BASE);
    expect(site.publisher).toEqual({ "@id": `${BASE}/#organization` });
  });
});

describe("productSchema", () => {
  const product = products[0];
  const schema = productSchema(product);

  it("emits a Product with brand, materials, and an absolute url/image", () => {
    expect(schema["@type"]).toBe("Product");
    expect(schema.name).toBe(product.name);
    expect(schema.url).toBe(`${BASE}/shop/${product.slug}`);
    expect(schema.image).toBe(`${BASE}/icon.png`);
    expect(schema.brand).toEqual({ "@type": "Brand", name: "Tailtelier" });
    expect(schema.material).toEqual(product.metals);
  });

  it("advertises a USD AggregateOffer from the 'from' price", () => {
    const offers = schema.offers as Record<string, unknown>;
    expect(offers["@type"]).toBe("AggregateOffer");
    expect(offers.priceCurrency).toBe("USD");
    expect(offers.lowPrice).toBe(product.priceFrom);
    expect(offers.offerCount).toBe(product.metals.length);
    expect(offers.availability).toBe("https://schema.org/InStock");
  });
});

describe("breadcrumbSchema", () => {
  it("numbers items from 1 and only links those with a path", () => {
    const schema = breadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Shop", path: "/shop" },
      { name: "Necklaces" },
    ]);
    expect(schema["@type"]).toBe("BreadcrumbList");
    const list = schema.itemListElement as Array<Record<string, unknown>>;
    expect(list).toHaveLength(3);
    expect(list[0]).toMatchObject({ position: 1, item: `${BASE}/` });
    expect(list[1]).toMatchObject({ position: 2, item: `${BASE}/shop` });
    expect(list[2]).toMatchObject({ position: 3, name: "Necklaces" });
    expect(list[2].item).toBeUndefined();
  });
});

describe("faqSchema", () => {
  it("mirrors every FAQ entry as a Question/Answer pair", () => {
    const schema = faqSchema();
    expect(schema["@type"]).toBe("FAQPage");
    const entities = schema.mainEntity as Array<Record<string, unknown>>;
    expect(entities).toHaveLength(FAQS.length);
    expect(entities[0]).toMatchObject({
      "@type": "Question",
      name: FAQS[0].q,
      acceptedAnswer: { "@type": "Answer", text: FAQS[0].a },
    });
  });
});
