"use client";

import type { CSSProperties } from "react";
import { css } from "@emotion/react";
import styled from "@emotion/styled";
import { carrierFaviconUrl, detectCarrier } from "../orders/carrier";

export type TrackShipmentButtonVariant = "primary" | "ghost";

const TrackLink = styled("a", {
  shouldForwardProp: (prop: string) => prop !== "variant",
})<{ variant: TrackShipmentButtonVariant }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-family: var(--sans, var(--font-inter), system-ui, sans-serif);
  font-weight: 600;
  font-size: 0.95rem;
  padding: 13px 26px;
  border-radius: 999px;
  cursor: pointer;
  border: 1px solid transparent;
  white-space: nowrap;
  text-decoration: none;
  transition: transform 0.15s ease, background 0.2s ease, border-color 0.2s ease,
    box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-2px);
  }

  &:active {
    transform: translateY(0);
  }

  &:focus-visible {
    outline: 2px solid var(--gold, #b08d57);
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;

    &:hover,
    &:active {
      transform: none;
    }
  }

  ${({ variant }) =>
    variant === "ghost"
      ? css`
          background: transparent;
          color: var(--ink, #2b2620);
          border-color: var(--line, #e6ddcf);

          &:hover {
            border-color: var(--ink, #2b2620);
          }
        `
      : css`
          background: var(--ink, #2b2620);
          color: var(--bg-soft, #fffdf9);

          &:hover {
            background: #1d1914;
            box-shadow: var(--shadow-sm, 0 8px 24px -16px rgba(43, 38, 32, 0.4));
          }
        `}
`;

// "Track your shipment" link, styled as a button. Shows the detected carrier's
// logo (its favicon) and an open-in-new-tab icon. Shared by the customer order
// page and the admin order detail so the treatment stays in one place.
export function TrackShipmentButton({
  url,
  variant = "ghost",
  className,
  style,
}: {
  url: string;
  variant?: TrackShipmentButtonVariant;
  className?: string;
  style?: CSSProperties;
}) {
  const carrier = detectCarrier(url);

  return (
    <TrackLink
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      variant={variant}
      className={className}
      style={style}
    >
      {carrier.faviconDomain ? (
        // eslint-disable-next-line @next/next/no-img-element -- tiny remote favicon; next/image would force a remotePatterns allow-list and an optimizer round-trip.
        <img
          src={carrierFaviconUrl(carrier.faviconDomain)}
          alt=""
          aria-hidden="true"
          width={18}
          height={18}
          loading="lazy"
          style={{ borderRadius: 4, flexShrink: 0 }}
        />
      ) : (
        <PackageGlyph />
      )}
      <span>
        Track your shipment
        {carrier.name ? ` · ${carrier.name}` : ""}
      </span>
      <ExternalIcon />
    </TrackLink>
  );
}

// Open-in-new-tab glyph: a box with an arrow leaving its top-right corner.
function ExternalIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path
        d="M14 4h6v6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20 4l-9 9"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Generic parcel glyph, shown when the carrier is unrecognised.
function PackageGlyph() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path
        d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M4 7.5l8 4.5 8-4.5M12 12v9"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
