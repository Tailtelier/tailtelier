// Small engraved-line marks for the landing page: a trailing arrow and the five
// marks that stand for each stage of a proof (state is a mark, not a colour).
// All share one 24px grid and a 1.4 stroke.

type MarkProps = { size?: number };

function Mark({ size = 24, children }: MarkProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function ArrowMark({ size = 18 }: MarkProps) {
  return (
    <Mark size={size}>
      <path d="M3 12h17M14 6l6 6-6 6" />
    </Mark>
  );
}

/** A photograph with a turned-up corner. */
export function PhotoMark(props: MarkProps) {
  return (
    <Mark {...props}>
      <path d="M4 5h16v11l-4 4H4z" />
      <path d="M16 20v-4h4" />
      <path d="M7 15l3.5-4 2.5 3 1.5-1.5L17 15" />
      <circle cx="9" cy="8.8" r="1.2" />
    </Mark>
  );
}

/** A proof sheet with its plate-mark. */
export function SheetMark(props: MarkProps) {
  return (
    <Mark {...props}>
      <rect x="4" y="3" width="16" height="18" />
      <rect x="7" y="6" width="10" height="9" />
      <path d="M8 18h8" />
    </Mark>
  );
}

/** A pencil and the line it leaves. */
export function PencilMark(props: MarkProps) {
  return (
    <Mark {...props}>
      <path d="M15.5 4.5l4 4L9 19l-5 1 1-5z" />
      <path d="M13.5 6.5l4 4" />
    </Mark>
  );
}

/** The studio's approval stamp. */
export function StampMark(props: MarkProps) {
  return (
    <Mark {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="6" strokeDasharray="1.5 1.8" />
      <path d="M9 12.2l2 2 4-4.4" />
    </Mark>
  );
}

/** A sealed envelope: the piece is on its way. */
export function PostMark(props: MarkProps) {
  return (
    <Mark {...props}>
      <rect x="3" y="6" width="18" height="12.5" />
      <path d="M3 6.5l9 6.5 9-6.5" />
      <circle cx="12" cy="13.6" r="2" />
    </Mark>
  );
}
