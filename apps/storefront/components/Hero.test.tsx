import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { renderWithProviders } from "@/lib/test/intl-render";
import { MetalPreferenceProvider } from "@/components/context/MetalPreferenceContext";
import { Hero } from "@/components/Hero";
import { ProductCard } from "@/components/ProductCard";
import { ShopHeaderBar } from "@/components/ShopHeaderBar";
import { products } from "@/lib/products";

vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

describe("Hero atelier showcase & #shop metal sync", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes("prefers-reduced-motion"),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });
  });

  it("starts in ALL 4 overview, opens floating card on selection, flips Collar Tag, and resets cleanly via ALL 4", () => {
    renderWithProviders(
      <MetalPreferenceProvider>
        <Hero />
      </MetalPreferenceProvider>
    );

    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.querySelector("em")?.textContent).toBe("metal");

    // Craft step rail buttons
    expect(screen.getByRole("button", { name: /01.*engrave/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /02.*cut/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /03.*polish/i })).toBeTruthy();

    // Right-side selector rail lists all 4 keepsakes with prices, none active initially
    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(4);
    expect(tabs[0].textContent).toContain("Collar Tag");
    expect(tabs[0].textContent).toContain("$49");
    expect(tabs[1].textContent).toContain("Keychain");
    expect(tabs[1].textContent).toContain("$44");
    expect(tabs[2].textContent).toContain("Necklace");
    expect(tabs[2].textContent).toContain("$69");
    expect(tabs[3].textContent).toContain("Bracelet");
    expect(tabs[3].textContent).toContain("$59");
    for (const tab of tabs) {
      expect(tab.getAttribute("aria-selected")).toBe("false");
    }

    // Floating bottom-left card is hidden in ALL 4 overview
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
    const all4Btn = screen.getByRole("button", { name: /all 4/i });
    expect(all4Btn.getAttribute("aria-pressed")).toBe("true");

    // Selecting 01 Collar Tag reveals floating card and Front / Reverse toggle
    fireEvent.click(tabs[0]);
    expect(tabs[0].getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(
      "Collar Tag"
    );
    const frontBtn = screen.getByRole("button", { name: /^Front$/i });
    const reverseBtn = screen.getByRole("button", { name: /^Reverse$/i });
    expect(frontBtn.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(reverseBtn);
    expect(reverseBtn.getAttribute("aria-pressed")).toBe("true");

    // Selecting 02 Keychain updates floating bottom-left card and hides Reverse toggle
    fireEvent.click(tabs[1]);
    expect(tabs[1].getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(
      "Keychain"
    );
    expect(screen.queryByRole("button", { name: /^Reverse$/i })).toBeNull();

    // Selecting 04 Bracelet then clicking ALL 4 clears active state and hides the card
    fireEvent.click(tabs[3]);
    expect(tabs[3].getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(
      "Bracelet"
    );
    fireEvent.click(all4Btn);
    expect(tabs[3].getAttribute("aria-selected")).toBe("false");
    expect(all4Btn.getAttribute("aria-pressed")).toBe("true");
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
  });

  it("keeps Stainless Steel and Golden Brass synchronized from Hero through #shop cards", () => {
    renderWithProviders(
      <MetalPreferenceProvider>
        <Hero />
        <ShopHeaderBar title="Four solid-metal forms." subtitle="Hand-finished." />
        <ProductCard product={products[0]} showMetalPreview />
      </MetalPreferenceProvider>
    );

    // Select Collar Tag so the floating card CTA link is visible
    const tabs = screen.getAllByRole("tab");
    fireEvent.click(tabs[0]);

    const brassButtons = screen.getAllByRole("button", {
      name: /golden brass/i,
    });
    expect(brassButtons).toHaveLength(2);
    expect(brassButtons[0].getAttribute("aria-pressed")).toBe("false");
    expect(brassButtons[1].getAttribute("aria-pressed")).toBe("false");

    // Toggle Golden Brass in Hero -> #shop toggle & card link immediately reflect Golden brass
    fireEvent.click(brassButtons[0]);
    expect(brassButtons[0].getAttribute("aria-pressed")).toBe("true");
    expect(brassButtons[1].getAttribute("aria-pressed")).toBe("true");

    const cardLink = screen.getByRole("link", { name: /pet collar tags/i });
    expect(cardLink.getAttribute("href")).toContain("metal=Golden%20brass");

    const heroCta = screen.getByRole("link", { name: /upload pet photo/i });
    expect(heroCta.getAttribute("href")).toContain("metal=Golden%20brass");
  });
});
