// Renders a chat message body, keeping its formatting: blank-line-separated
// blocks become paragraphs (spaced by the bubble's `p + p` rule, tighter than
// a full empty line so longer messages like the greeting stay compact), and
// single line breaks inside a block are kept by `white-space: pre-wrap`.
export function MessageText({ body }: { body: string }) {
  return (
    <>
      {body.split(/\n\s*\n/).map((para, i) => (
        <p key={i}>{para}</p>
      ))}
    </>
  );
}
