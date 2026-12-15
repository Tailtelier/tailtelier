"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { uploadPhoto } from "@/lib/storage-client";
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
  UploadStatus,
  UploadThumb,
} from "@/components/ui/BuyForm";
import { useCart } from "@/components/hooks/useCart";
import { DesignModeOption } from "@/components/DesignModeOption";
import {
  DEFAULT_DESIGN_MODE,
  type DesignMode,
} from "@/lib/orders/design-mode";

// Where uploads land within the Blob store (mirrors PHOTO_PATH_PREFIX in
// lib/storage.ts; inlined so this client component doesn't pull the server env
// module into the browser bundle).
const PHOTO_PATH_PREFIX = "pet-photos";

type UploadState = "idle" | "uploading" | "done" | "error";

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
  const t = useTranslations("productBuyForm");
  const { addItem, items, setDesignMode } = useCart();
  const [metal, setMetal] = useState(metals[0]);
  // This page's design experience: always starts at Design with Us (never
  // restored from a previous visit). `null` means the customer hasn't picked
  // one, so adding to a non-empty cart keeps the cart's existing choice.
  const [designChoice, setDesignChoice] = useState<DesignMode | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [added, setAdded] = useState(false);

  // Tracks the most recent file selection so in-flight background jobs (the
  // thumbnail and the Blob upload) can tell whether their result is still
  // current before committing it to state.
  const latestSelection = useRef<File | null>(null);
  // The in-flight upload, so submit can await it if the user clicks Add to cart
  // before it resolves.
  const uploadRef = useRef<{ file: File; promise: Promise<string | null> } | null>(
    null
  );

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
    latestSelection.current = selected;

    // Build the small, persistable thumbnail for the cart in the background;
    // ignore a stale result if the selection changed before it finished.
    setThumbnail(null);
    if (selected) {
      makeThumbnail(selected).then((thumb) => {
        if (latestSelection.current === selected) setThumbnail(thumb);
      });
    }

    // Upload the original to Blob storage so the studio gets the real photo.
    setPhotoUrl(null);
    setUploadState(selected ? "uploading" : "idle");
    uploadRef.current = null;
    if (selected) {
      const promise = uploadPhoto(selected, PHOTO_PATH_PREFIX);
      uploadRef.current = { file: selected, promise };
      promise.then((url) => {
        if (latestSelection.current !== selected) return;
        setPhotoUrl(url);
        setUploadState(url ? "done" : "error");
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
    setPhotoUrl(null);
    setUploadState("idle");
    latestSelection.current = null;
    uploadRef.current = null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    // A photo is required: the studio can't make the piece without one, so the
    // form can't be added to the cart until one is chosen. The CTA is disabled
    // in this state, but guard here too in case the form is submitted another
    // way (e.g. Enter in a future field).
    if (!file) return;
    // If the upload for the current file is still in flight, wait for it so the
    // cart line carries the stored URL; degrade to filename-only on failure.
    let url = photoUrl;
    const pending = uploadRef.current;
    if (!url && pending && pending.file === file) {
      url = await pending.promise;
    }
    addItem({
      slug,
      name,
      metal,
      price,
      photo: file?.name ?? undefined,
      photoPreview: thumbnail ?? undefined,
      photoUrl: url ?? undefined,
    });
    // The design experience is order-level and lives in the cart. Apply this
    // page's choice when the customer actively picked one, or when it starts a
    // new order (empty cart); otherwise keep what the cart already has.
    if (designChoice !== null || items.length === 0) {
      setDesignMode(designChoice ?? DEFAULT_DESIGN_MODE);
    }
    // Reset the form's transient selections so the next configuration starts
    // fresh: clear the chosen photo/upload state and return the metal and the
    // design experience to their defaults. The cart line keeps its own
    // snapshot of what was just added.
    clearFile();
    setMetal(metals[0]);
    setDesignChoice(null);
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  }

  return (
    <BuyFields onSubmit={handleSubmit}>
      <BuyField>
        <BuyLabel>{t("chooseMetal")}</BuyLabel>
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
        <BuyLabel>{t("uploadPhoto")}</BuyLabel>
        <UploadInput
          id={inputId}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
        />
        {file && previewUrl ? (
          <UploadPreview>
            <UploadThumb
              src={previewUrl}
              alt={t("previewAlt", { name: file.name })}
            />
            <UploadMeta>
              <UploadFileName>{file.name}</UploadFileName>
              <UploadFileSize>{formatFileSize(file.size)}</UploadFileSize>
              {uploadState === "uploading" && (
                <UploadStatus>{t("savingPhoto")}</UploadStatus>
              )}
              {uploadState === "done" && (
                <UploadStatus data-state="done">{t("photoSaved")}</UploadStatus>
              )}
              {uploadState === "error" && (
                <UploadStatus>{t("photoError")}</UploadStatus>
              )}
              <UploadActions>
                <UploadChange htmlFor={inputId}>{t("change")}</UploadChange>
                <UploadAction type="button" onClick={clearFile}>
                  {t("remove")}
                </UploadAction>
              </UploadActions>
            </UploadMeta>
          </UploadPreview>
        ) : (
          <UploadDropzone htmlFor={inputId}>
            <span>{t("choosePhoto")}</span>
          </UploadDropzone>
        )}
        <UploadHint>{t("hint")}</UploadHint>
      </BuyField>

      {/* Order-level, not per-product: written to the cart on add. */}
      <BuyField>
        <DesignModeOption
          idPrefix={`product-${slug}`}
          confirm
          value={designChoice}
          onChange={setDesignChoice}
        />
      </BuyField>

      <BuyCta
        type="submit"
        variant="primary"
        size="lg"
        // Require a photo, and wait for the upload to settle before letting the
        // customer add to cart. Storage is optional, so an "error" (which also
        // covers storage being disabled) still allows checkout — the photo then
        // degrades to the file name and the studio confirms after purchase.
        disabled={!file || uploadState === "uploading"}
      >
        {added
          ? t("addedToCart")
          : !file
            ? t("addPhotoToContinue")
            : uploadState === "uploading"
              ? t("savingPhoto")
              : t("addToCart", { price })}
      </BuyCta>
    </BuyFields>
  );
}
