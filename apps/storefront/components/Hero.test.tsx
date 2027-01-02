import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Hero } from "@/components/Hero";
import { ProductCard } from "@/components/ProductCard";
import { products } from "@/lib/products";
import { renderWithProviders } from "@/lib/test/intl-render";

function mockMatchMedia(reduced: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query.includes("prefers-reduced-motion") ? reduced : false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe("Hero atelier scroll showcase", () => {
  beforeEach(() => {
    mockMatchMedia(false);
    vi.stubGlobal("scrollTo", vi.fn());
  });

  it("renders the stage heading with an italic Inria Serif accent word and the 3-step craft rail", () => {
    renderWithProviders(<Hero />);

    const heading = screen.getByRole("heading", { level: 1 });
    const em = heading.querySelector("em");
    expect(em).toBeInTheDocument();
    expect(em?.textContent).toBe("solid");

    const craftRail = screen.getByRole("tablist", {
      name: /atelier craft phases/i,
    });
    expect(within(craftRail).getByRole("tab", { name: /01.*engrave/i })).toBeInTheDocument();
    expect(within(craftRail).getByRole("tab", { name: /02.*cut/i })).toBeInTheDocument();
    expect(within(craftRail).getByRole("tab", { name: /03.*polish/i })).toBeInTheDocument();
  });

  it("enters interactive mode under reduced motion with all 4 synced keepsakes and Front/Reverse Collar Tag toggle", async () => {
    mockMatchMedia(true);
    const user = userEvent.setup();
    renderWithProviders(<Hero />);

    const keepsakeRail = screen.getByRole("tablist", {
      name: /keepsake collection selector/i,
    });
    expect(within(keepsakeRail).getByRole("tab", { name: /collar tag/i })).toHaveAttribute(
      "aria-selected",
      "true"
    );

    // Collar Tag exposes Front / Reverse toggle and directional 01 ENGRAVE replay cue
    const frontBtn = screen.getByRole("button", { name: /^front$/i });
    const reverseBtn = screen.getByRole("button", { name: /^reverse$/i });
    expect(frontBtn).toHaveAttribute("aria-pressed", "true");
    await user.click(reverseBtn);
    expect(reverseBtn).toHaveAttribute("aria-pressed", "true");

    const replayBtn = screen.getByRole("button", { name: /01 engrave/i });
    expect(replayBtn.querySelector("svg")).toBeInTheDocument();
    expect(document.querySelector('[stroke-dasharray]')).not.toBeInTheDocument();

    // Selecting Keychain updates the right rail and floating card and hides Front/Reverse
    await user.click(within(keepsakeRail).getByRole("tab", { name: /keychain/i }));
    expect(screen.queryByRole("button", { name: /^reverse$/i })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: /keychain/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /customize/i })).toHaveAttribute(
      "href",
      "/shop/keychains?metal=Stainless%20steel#upload"
    );
  });

  it("synchronizes Stainless Steel / Golden Brass toggle between Hero and #shop ProductCard with preloaded dual layers", async () => {
    mockMatchMedia(true);
    const user = userEvent.setup();
    renderWithProviders(
      <>
        <Hero />
        <ProductCard product={products[0]} />
      </>
    );

    const cardImg = screen.getByAltText(/pet collar tags — stainless steel/i);
    expect(cardImg).toHaveAttribute("src", "/atelier/keepsake-collar-tag-steel.webp");

    // Companion brass layer stays pre-mounted in the card stack for instant zero-flash crossfade
    const cardArticle = cardImg.closest("article");
    expect(cardArticle?.querySelector('img[src="/atelier/keepsake-collar-tag-brass.webp"]')).toBeInTheDocument();

    const brassButtons = screen.getAllByRole("button", { name: /golden brass/i });
    await user.click(brassButtons[0]);

    const brassCardImg = screen.getByAltText(/pet collar tags — golden brass/i);
    expect(brassCardImg).toHaveAttribute("src", "/atelier/keepsake-collar-tag-brass.webp");
    expect(screen.getAllByRole("link", { name: /customize/i })[0]).toHaveAttribute(
      "href",
      "/shop/collar-tags?metal=Golden%20brass#upload"
    );
  });
});
