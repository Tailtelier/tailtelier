"use client";

import { useState } from "react";
import { Button } from "@/components/Button";
import { useCart } from "./CartContext";

export function ProductBuyForm({
  slug,
  name,
  price,
  metals,
}: {
  slug: string;
  name: string;
  price: number;
  metals: string[];
}) {
  const { addItem } = useCart();
  const [metal, setMetal] = useState(metals[0]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    addItem({ slug, name, metal, price, photo: fileName ?? undefined });
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  }

  return (
    <form className="buy" onSubmit={handleSubmit}>
      <div className="buy-field">
        <span className="buy-label">Choose your metal</span>
        <div className="metal-options">
          {metals.map((m) => (
            <button
              type="button"
              key={m}
              className={`metal-chip${metal === m ? " selected" : ""}`}
              onClick={() => setMetal(m)}
              aria-pressed={metal === m}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="buy-field">
        <span className="buy-label">Upload your pet&apos;s photo</span>
        <label className="upload">
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
          />
          <span>{fileName ? `✓ ${fileName}` : "Choose a photo…"}</span>
        </label>
        <p className="upload-hint">
          Any clear photo works — our team reviews every order.
        </p>
      </div>

      <Button type="submit" variant="primary" size="lg" className="buy-cta">
        {added ? "Added to cart ✓" : `Add to cart — $${price}`}
      </Button>
    </form>
  );
}
