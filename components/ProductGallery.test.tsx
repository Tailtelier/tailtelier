import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ProductGallery } from "@/components/ProductGallery";
import type { ProductImage } from "@/lib/products";

const images: ProductImage[] = [
  { src: "/collar-tags/a.jpg", alt: "Tag photo A" },
  { src: "/collar-tags/b.jpg", alt: "Tag photo B" },
];

const icon = <svg data-testid="fallback-icon" />;

describe("ProductGallery", () => {
  it("shows the first photo as the main image and a thumbnail per photo", () => {
    render(<ProductGallery images={images} icon={icon} tag="Hand-finished" />);

    // Main image is the first photo (alt text is exposed).
    expect(screen.getByAltText("Tag photo A")).toBeInTheDocument();
    // One tab per photo.
    expect(screen.getAllByRole("tab")).toHaveLength(2);
    expect(screen.getByText("Hand-finished")).toBeInTheDocument();
    // The icon fallback is not rendered while photos load.
    expect(screen.queryByTestId("fallback-icon")).not.toBeInTheDocument();
  });

  it("renders carousel prev/next arrows alongside the thumbnail track", () => {
    render(<ProductGallery images={images} icon={icon} />);

    // The thumbnails live in a scrollable tablist with paging arrows.
    expect(screen.getByRole("tablist", { name: "Product photos" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous photos" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next photos" })).toBeInTheDocument();
  });

  it("switches the main image when a thumbnail is selected", () => {
    render(<ProductGallery images={images} icon={icon} />);

    fireEvent.click(screen.getByRole("tab", { name: "Tag photo B" }));

    expect(screen.getByAltText("Tag photo B")).toBeInTheDocument();
  });

  it("drops a photo that fails to load and falls back to the icon when all fail", () => {
    render(<ProductGallery images={images} icon={icon} />);

    // Fail the main image — the gallery advances to the remaining photo.
    fireEvent.error(screen.getByAltText("Tag photo A"));
    expect(screen.getByAltText("Tag photo B")).toBeInTheDocument();

    // Fail the last photo too — the keepsake icon takes over.
    fireEvent.error(screen.getByAltText("Tag photo B"));
    expect(screen.getByTestId("fallback-icon")).toBeInTheDocument();
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
  });
});
