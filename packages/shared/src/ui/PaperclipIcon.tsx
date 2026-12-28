/**
 * Paperclip glyph for the "attach a photo" control in the order-conversation
 * composers (customer and studio). An inline stroke SVG drawn with
 * `currentColor`, matching the icon style used elsewhere in the app (see
 * `TrackShipmentButton`) — the project deliberately carries no icon-library
 * dependency, and an emoji renders inconsistently across platforms.
 */
export function PaperclipIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path
        d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
