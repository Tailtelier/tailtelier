"use client";

import { useEffect, useRef, useState } from "react";
import {
  BuyCta,
  BuyField,
  BuyFields,
  BuyLabel,
  MetalChip,
  MetalOptions,
  UploadAction,
  UploadActions,
  UploadChange,
  UploadDropzone,
  UploadFileName,
  UploadFileSize,
  UploadHint,
  UploadInput,
  UploadMeta,
  UploadPreview,
  UploadThumb,
} from "@/components/ui/BuyForm";
import { useCart } from "@/components/hooks/useCart";

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Downscale an image file to a small JPEG data URL suitable for persisting on
 * the cart line in localStorage (which is bounded to a few MB). The cart only
 * needs a thumbnail, so we cap the longest edge at `max` px. Returns null if
 * the browser can't decode/encode the image (in which case the cart falls back
 * to showing the file name).
 */
async function makeThumbnail(file: File, max = 320): Promise<string | null> {
  if (typeof document === "undefined") return null;

  const dataUrl = await new Promise<string | null>((resolve) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve(typeof reader.result === "string" ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
  if (!dataUrl) return null;

  const img = new Image();
  const loaded = await new Promise<boolean>((resolve) => {
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = dataUrl;
  });
  if (!loaded || !img.width || !img.height) return null;

  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, w, h);

  try {
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch {
    return null;
  }
}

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
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  // Tracks the most recent file selection so an in-flight thumbnail job can
  // tell whether its result is still current before committing it to state.
  const latestSelection = useRef<File | null>(null);

  // A stable id so the dropzone/"Change" <label>s can target the hidden input,
  // unique per product in case multiple buy forms share a page.
  const inputId = `pet-photo-${slug}`;

  // Object URLs hold a reference to the file blob; revoke the last one when it
  // changes or the form unmounts so we don't leak memory.
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0] ?? null;
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return selected ? URL.createObjectURL(selected) : null;
    });
    setFile(selected);
    // Build the small, persistable thumbnail for the cart in the background;
    // ignore a stale result if the selection changed before it finished.
    setThumbnail(null);
    latestSelection.current = selected;
    if (selected) {
      makeThumbnail(selected).then((thumb) => {
        if (latestSelection.current === selected) setThumbnail(thumb);
      });
    }
  }

  function clearFile() {
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setFile(null);
    setThumbnail(null);
    latestSelection.current = null;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    addItem({
      slug,
      name,
      metal,
      price,
      photo: file?.name ?? undefined,
      photoPreview: thumbnail ?? undefined,
    });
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
        <UploadInput
          id={inputId}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
        />
        {file && previewUrl ? (
          <UploadPreview>
            <UploadThumb src={previewUrl} alt={`Preview of ${file.name}`} />
            <UploadMeta>
              <UploadFileName>{file.name}</UploadFileName>
              <UploadFileSize>{formatFileSize(file.size)}</UploadFileSize>
              <UploadActions>
                <UploadChange htmlFor={inputId}>Change</UploadChange>
                <UploadAction type="button" onClick={clearFile}>
                  Remove
                </UploadAction>
              </UploadActions>
            </UploadMeta>
          </UploadPreview>
        ) : (
          <UploadDropzone htmlFor={inputId}>
            <span>Choose a photo…</span>
          </UploadDropzone>
        )}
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
