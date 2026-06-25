"use client";

import { useState } from "react";
import {
  BuyCta,
  BuyField,
  BuyFields,
  BuyLabel,
  MetalChip,
  MetalOptions,
  UploadDropzone,
  UploadHint,
} from "@/components/ui/BuyForm";
import { useCart } from "@/components/hooks/useCart";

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
    <BuyFields onSubmit={handleSubmit}>
      <BuyField>
        <BuyLabel>Choose your metal</BuyLabel>
        <MetalOptions>
          {metals.map((m) => (
            <MetalChip
              type="button"
              key={m}
              onClick={() => setMetal(m)}
              aria-pressed={metal === m}
            >
              {m}
            </MetalChip>
          ))}
        </MetalOptions>
      </BuyField>

      <BuyField>
        <BuyLabel>Upload your pet&apos;s photo</BuyLabel>
        <UploadDropzone>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
          />
          <span>{fileName ? `✓ ${fileName}` : "Choose a photo…"}</span>
        </UploadDropzone>
        <UploadHint>
          Any clear photo works — our team reviews every order.
        </UploadHint>
      </BuyField>

      <BuyCta type="submit" variant="primary" size="lg">
        {added ? "Added to cart ✓" : `Add to cart — $${price}`}
      </BuyCta>
    </BuyFields>
  );
}
