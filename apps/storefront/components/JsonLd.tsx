/**
 * Renders a block of JSON-LD structured data as a <script type="application/
 * ld+json"> tag. Search engines read this to build rich results (product
 * cards, breadcrumbs, FAQ, organization knowledge panels).
 *
 * The payload is serialized with JSON.stringify and injected via
 * dangerouslySetInnerHTML — this is the standard, framework-recommended way to
 * embed JSON-LD in Next.js. The data here is always built from our own static
 * content (never user input), so there is no injection surface.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
