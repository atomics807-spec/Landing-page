import { serializeJsonLd } from '@/lib/structured-data';

/**
 * Inline JSON-LD block. Rendered on the server so crawlers receive the full
 * entity graph in the initial HTML response.
 */
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
