import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { renderWithProviders } from "@/lib/test/intl-render";

const replace = vi.fn();
vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/checkout/success",
}));

import { LocaleSwitcher } from "@/components/LocaleSwitcher";

describe("LocaleSwitcher", () => {
  beforeEach(() => {
    replace.mockClear();
    window.history.replaceState({}, "", "/checkout/success?session_id=cs_test_123");
  });

  it("keeps the query string (e.g. ?session_id=) when switching language", () => {
    renderWithProviders(<LocaleSwitcher />);
    fireEvent.click(screen.getByRole("button", { name: /language/i }));
    fireEvent.click(screen.getByRole("option", { name: /espa/i }));
    expect(replace).toHaveBeenCalledWith(
      { pathname: "/checkout/success", query: { session_id: "cs_test_123" } },
      { locale: "es" }
    );
  });
});
