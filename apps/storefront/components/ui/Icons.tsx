"use client";

export function ArrowRightIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path
        d="M3 8h10M9.5 4.25L13.25 8 9.5 11.75"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ArrowDownIcon({ size = 13 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path
        d="M8 3v10M4.5 9.5L8 13l3.5-3.5"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PlusIcon({ size = 15 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path
        d="M8 3v10M3 8h10"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CloseIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path
        d="M4 4l8 8M12 4l-8 8"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ChevronDownIcon({ size = 13 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path
        d="M4 6l4 4 4-4"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CameraIcon({ size = 15 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path
        d="M2.5 6.2a1.7 1.7 0 0 1 1.7-1.7h1.4l1.1-1.5h4.6l1.1 1.5h1.4a1.7 1.7 0 0 1 1.7 1.7v7.1a1.7 1.7 0 0 1-1.7 1.7H4.2a1.7 1.7 0 0 1-1.7-1.7V6.2Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <circle cx="9" cy="9.6" r="2.6" stroke="currentColor" strokeWidth="1.35" />
    </svg>
  );
}

export function BagIcon({ size = 15 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path
        d="M3.5 6.2h11l-.9 8.4a1.4 1.4 0 0 1-1.4 1.2H5.8a1.4 1.4 0 0 1-1.4-1.2l-.9-8.4Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path
        d="M6.4 6.2V5a2.6 2.6 0 0 1 5.2 0v1.2"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MizuhikiKnotIcon({
  width = 19,
  height = 35,
}: {
  width?: number;
  height?: number;
}) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 22 40"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      {/* Top & bottom silk cord stems joining the vertical rail */}
      <path
        d="M11 1v6.2M11 32.8V39"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Outer braided figure-8 mizuhiki double loop */}
      <path
        d="M11 6.5C5.6 10.6 5.2 15.8 11 20C16.8 24.2 16.4 29.4 11 33.5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M11 6.5C16.4 10.6 16.8 15.8 11 20C5.2 24.2 5.6 29.4 11 33.5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* Inner woven silk strand highlight for dimensional depth */}
      <path
        d="M11 9.8C7.8 12.6 7.7 16.2 11 20C14.3 23.8 14.2 27.4 11 30.2"
        stroke="#e6927d"
        strokeWidth="0.95"
        strokeLinecap="round"
        opacity="0.72"
      />
      <path
        d="M11 9.8C14.2 12.6 14.3 16.2 11 20C7.7 23.8 7.8 27.4 11 30.2"
        stroke="#e6927d"
        strokeWidth="0.95"
        strokeLinecap="round"
        opacity="0.55"
      />
      {/* Center silk bind */}
      <ellipse cx="11" cy="20" rx="2.6" ry="2.2" fill="currentColor" />
      <circle cx="10.4" cy="19.4" r="0.8" fill="#f0b09e" opacity="0.65" />
    </svg>
  );
}
