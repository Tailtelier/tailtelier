export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M16 28c6 0 10-4 10-9 0-4-3-7-6-7-2 0-3 1-4 1s-2-1-4-1c-3 0-6 3-6 7 0 5 4 9 10 9z"
        fill="currentColor"
      />
      <circle cx="9" cy="9" r="2.4" fill="currentColor" />
      <circle cx="16" cy="6.5" r="2.6" fill="currentColor" />
      <circle cx="23" cy="9" r="2.4" fill="currentColor" />
    </svg>
  );
}
