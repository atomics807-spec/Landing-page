import type { MetadataRoute } from 'next';
import { createClient } from '@supabase/supabase-js';
import { getSiteUrl } from '@/lib/seo';
import { locales } from '@/i18n';
import { subsidiaries } from '@/lib/subsidiaries';

/**
 * The sitemap is built from the same route list the app actually serves, so it
 * can never advertise a redirecting URL. The previous version emitted the naked
 * root (`https://www.parayscoconsulting.com`), which the middleware 308s to
 * `/en`; that single entry is what Search Console reported as "Page with
 * redirect". Every entry below is a 200 response with a self-referencing
 * canonical.
 *
 * Supabase-backed entries are fetched at request time (the DB is not available
 * during `next build`) and the sitemap degrades to the static routes on error.
 */
export const dynamic = 'force-dynamic';

interface StaticRoute {
  path: string;
  priority: number;
}

// Ordered by business value. Only pages that render a unique, indexable
// document belong here.
const staticRoutes: StaticRoute[] = [
  { path: '/services', priority: 0.9 },
  { path: '/about', priority: 0.8 },
  { path: '/contact', priority: 0.8 },
  { path: '/properties', priority: 0.8 },
  { path: '/sourcing', priority: 0.7 },
  { path: '/products', priority: 0.7 },
  { path: '/consultants', priority: 0.7 },
  { path: '/team', priority: 0.6 },
  { path: '/blog', priority: 0.7 },
  { path: '/gallery', priority: 0.5 },
  { path: '/careers', priority: 0.5 },
  { path: '/privacy', priority: 0.2 },
  { path: '/terms', priority: 0.2 },
  { path: '/cookies', priority: 0.2 },
];

interface DynamicEntry {
  path: string;
  updatedAt?: string;
  priority: number;
}

async function fetchDynamicContent() {
  const blog: DynamicEntry[] = [];
  const properties: DynamicEntry[] = [];

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return { blog, properties };
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false },
    });

    // Scope every query to the rows the public pages actually render: published
    // articles and active listings. `slug` is the canonical URL segment; the
    // UUID id is only a legacy fallback for rows created before slugs were used.
    const [postsResult, propertiesResult] = await Promise.all([
      supabase
        .from('newsletters')
        .select('id, slug, updated_at')
        .eq('is_published', true)
        .order('published_at', { ascending: false }),
      supabase
        .from('properties')
        .select('id, updated_at')
        .eq('is_active', true)
        .order('updated_at', { ascending: false }),
    ]);

    for (const post of postsResult.data ?? []) {
      const segment = post.slug || post.id;
      if (segment) {
        blog.push({ path: `/blog/${segment}`, updatedAt: post.updated_at, priority: 0.6 });
      }
    }

    for (const property of propertiesResult.data ?? []) {
      if (property.id) {
        properties.push({
          path: `/properties/${property.id}`,
          updatedAt: property.updated_at,
          priority: 0.6,
        });
      }
    }
  } catch (error) {
    // Never fail the sitemap because of a transient data-layer issue.
    console.error('Failed to fetch dynamic routes for sitemap:', error);
  }

  return { blog, properties };
}

/** English <-> French reciprocal hreflang map for a sitemap entry. */
function localeAlternates(baseUrl: string, path: string): MetadataRoute.Sitemap[number]['alternates'] {
  const suffix = path === '/' ? '' : path;
  return {
    languages: {
      en: `${baseUrl}/en${suffix}`,
      fr: `${baseUrl}/fr${suffix}`,
      'x-default': `${baseUrl}/en${suffix}`,
    },
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();
  const { blog, properties } = await fetchDynamicContent();

  const entries: MetadataRoute.Sitemap = [];

  // Locale homepages. The naked root is intentionally absent: it is a 308 to
  // /en and therefore not a canonical URL.
  for (const locale of locales) {
    entries.push({
      url: `${baseUrl}/${locale}`,
      priority: 1,
      changeFrequency: 'weekly',
      alternates: localeAlternates(baseUrl, '/'),
    });
  }

  for (const route of staticRoutes) {
    for (const locale of locales) {
      entries.push({
        url: `${baseUrl}/${locale}${route.path}`,
        priority: route.priority,
        changeFrequency: route.priority >= 0.7 ? 'weekly' : 'monthly',
        alternates: localeAlternates(baseUrl, route.path),
      });
    }
  }

  // Subsidiary company landing pages (one per company, under every locale).
  for (const company of subsidiaries) {
    const path = `/subsidiaries/${company.slug}`;
    for (const locale of locales) {
      entries.push({
        url: `${baseUrl}/${locale}${path}`,
        priority: 0.6,
        changeFrequency: 'monthly',
        alternates: localeAlternates(baseUrl, path),
      });
    }
  }

  // Blog articles and property listings. `lastModified` is the real row
  // timestamp; it is omitted when the data layer did not return one rather than
  // fabricating a freshness signal.
  for (const entry of [...blog, ...properties]) {
    for (const locale of locales) {
      entries.push({
        url: `${baseUrl}/${locale}${entry.path}`,
        lastModified: entry.updatedAt ? new Date(entry.updatedAt) : undefined,
        priority: entry.priority,
        changeFrequency: 'monthly',
        alternates: localeAlternates(baseUrl, entry.path),
      });
    }
  }

  return entries;
}
