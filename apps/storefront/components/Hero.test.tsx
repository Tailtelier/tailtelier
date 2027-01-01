import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { Hero } from "@/components/Hero";
import { ProductCard } from "@/components/ProductCard";
import { AtelierShowcaseProvider } from "@/components/context/AtelierShowcaseContext";
import { getProduct } from "@/lib/products";
import { renderWithProviders } from "@/lib/test/intl-render";

// Stub next/navigation & i18n Link cleanly for jsdom tests
vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

beforeEach(() => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query.includes("prefers-reduced-motion"),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
  window.scrollTo = vi.fn();
});

describe("Hero interactive pinned scroll stage", () => {
  it("opens directly on 01 Collar Tag ($49) with all four on-piece circular pins", () => {
    renderWithProviders(
      <AtelierShowcaseProvider>
        <Hero />
      </AtelierShowcaseProvider>
    );

    // Floating info card starts on 01 Collar Tag ($49)
    expect(screen.getByRole("heading", { level: 2, name: "Collar Tag" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /01 Collar Tag — \$49/i })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: /02 Keychain — \$44/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /03 Necklace — \$69/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /04 Bracelet — \$59/i })).toBeInTheDocument();

    // Customize link targets collar-tags in stainless steel by default
    const cta = screen.getByRole("link", { name: /Customize/i });
    expect(cta).toHaveAttribute(
      "href",
      "/shop/collar-tags?metal=Stainless%20steel#upload"
    );
  });

  it("updates the floating info card immediately on pin hover, pin click, and metal toggle", () => {
    renderWithProviders(
      <AtelierShowcaseProvider>
        <Hero />
      </AtelierShowcaseProvider>
    );

    // Hovering Pin 03 Necklace previews Necklace immediately
    const pin03 = screen.getByRole("button", { name: /03 Necklace — \$69/i });
    fireEvent.mouseEnter(pin03);
    expect(screen.getByRole("heading", { level: 2, name: "Necklace" })).toBeInTheDocument();

    // Clicking Pin 02 Keychain locks selection and updates Customize CTA
    const pin02 = screen.getByRole("button", { name: /02 Keychain — \$44/i });
    fireEvent.click(pin02);
    expect(screen.getByRole("heading", { level: 2, name: "Keychain" })).toBeInTheDocument();

    // Switching to Golden Brass updates CTA metal param immediately
    fireEvent.click(screen.getByRole("button", { name: "Golden Brass" }));
    expect(screen.getByRole("link", { name: /Customize/i })).toHaveAttribute(
      "href",
      "/shop/keychains?metal=Golden%20brass#upload"
    );
  });

  it("supports keyboard navigation on the right-side vertical selector rail", () => {
    renderWithProviders(
      <AtelierShowcaseProvider>
        <Hero />
      </AtelierShowcaseProvider>
    );

    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(4);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(tabs[0], { key: "ArrowDown" });
    expect(screen.getByRole("heading", { level: 2, name: "Keychain" })).toBeInTheDocument();

    fireEvent.keyDown(tabs[1], { key: "End" });
    expect(screen.getByRole("heading", { level: 2, name: "Bracelet" })).toBeInTheDocument();
  });

  it("syncs metal finish smoothly from the Hero stage into #shop ProductCard below", () => {
    const collarTag = getProduct("collar-tags")!;
    renderWithProviders(
      <AtelierShowcaseProvider>
        <Hero />
        <ProductCard product={collarTag} indexNum="01" />
      </AtelierShowcaseProvider>
    );

    // Toggle Golden Brass inside Hero's floating info card
    const brassButtons = screen.getAllByRole("button", { name: "Golden Brass" });
    fireEvent.click(brassButtons[0]);

    // Both Hero CTA and ProductCard Customize link carry Golden brass
    const customizeLinks = screen.getAllByRole("link", { name: /Customize/i });
    for (const link of customizeLinks) {
      expect(link).toHaveAttribute(
        "href",
        "/shop/collar-tags?metal=Golden%20brass#upload"
      );
    }

    // Independent per-card switch back to Stainless Steel works directly on the card
    const cardSteelButton = screen.getAllByRole("button", {
      name: "Stainless Steel",
    })[1];
    fireEvent.click(cardSteelButton);
    expect(customizeLinks[1]).toHaveAttribute(
      "href",
      "/shop/collar-tags?metal=Stainless%20steel#upload"
    );
  });
});
