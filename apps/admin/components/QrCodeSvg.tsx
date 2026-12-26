"use client";

import { useMemo } from "react";
import QRCode from "qrcode";

// Render a crisp SVG QR code directly from the QR module matrix without
// `dangerouslySetInnerHTML` or `data:` image URLs so strict CSP policies never
// block TOTP enrollment.
export function QrCodeSvg({
  value,
  size = 200,
  label = "Authenticator app QR code",
}: {
  value: string;
  size?: number;
  label?: string;
}) {
  const matrix = useMemo(() => {
    const qr = QRCode.create(value, { errorCorrectionLevel: "M" });
    const count = qr.modules.size;
    const cells: Array<{ x: number; y: number }> = [];
    for (let y = 0; y < count; y++) {
      for (let x = 0; x < count; x++) {
        if (qr.modules.get(x, y)) {
          cells.push({ x, y });
        }
      }
    }
    return { count, cells };
  }, [value]);

  const quietZone = 4;
  const viewBoxSize = matrix.count + quietZone * 2;

  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      shapeRendering="crispEdges"
      style={{
        display: "block",
        background: "#ffffff",
        borderRadius: 12,
        border: "1px solid #e6ddcf",
      }}
    >
      <rect width={viewBoxSize} height={viewBoxSize} fill="#ffffff" />
      {matrix.cells.map(({ x, y }) => (
        <rect
          key={`${x}-${y}`}
          x={x + quietZone}
          y={y + quietZone}
          width={1}
          height={1}
          fill="#2b2620"
        />
      ))}
    </svg>
  );
}
