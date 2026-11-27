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
 * Supabase-backed entries are revalidated hourly. If the data layer is
 * unavailable during a build, the index still advertises the static child and
 * the dynamic children render on demand.
 */
export const revalidate = 3600;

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

const STATIC_SITEMAP_ID = 0;
const BLOG_ID_OFFSET = 1;
const PROPERTY_ID_OFFSET = 10_001;
const DYNAMIC_CHUNK_SIZE = 1000;

function getSupabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) return null;
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false },
  });
}

async function countDynamicContent(): Promise<{ blog: number; properties: number; ok: boolean }> {
  const supabase = getSupabase();
  if (!supabase) return { blog: 0, properties: 0, ok: false };

  try {
    const [posts, properties] = await Promise.all([
      supabase
        .from('newsletters')
        .select('*', { count: 'exact', head: true })
        .eq('is_published', true),
      supabase
        .from('properties')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true),
    ]);

    return {
      blog: posts.count ?? 0,
      properties: properties.count ?? 0,
      ok: !posts.error && !properties.error,
    };
  } catch {
    return { blog: 0, properties: 0, ok: false };
  }
}

/**
 * Split dynamic URLs into child sitemaps. Google rejects a single sitemap with
 * more than 50,000 URLs or 50 MB, so each child carries at most 1,000 items
 * (2,000 locale URLs). `/sitemap.xml` becomes the index Next generates for
 * these ids.
 */
export async function generateSitemaps(): Promise<{ id: number }[]> {
  const { blog, properties, ok } = await countDynamicContent();
  const ids: { id: number }[] = [{ id: STATIC_SITEMAP_ID }];

  const blogChunks = Math.ceil(blog / DYNAMIC_CHUNK_SIZE);
  for (let i = 0; i < blogChunks; i += 1) {
    ids.push({ id: BLOG_ID_OFFSET + i });
  }

  const propertyChunks = Math.ceil(properties / DYNAMIC_CHUNK_SIZE);
  for (let i = 0; i < propertyChunks; i += 1) {
    ids.push({ id: PROPERTY_ID_OFFSET + i });
  }

  // A transient count failure must not remove every dynamic URL from the index.
  if (!ok && blogChunks === 0 && propertyChunks === 0) {
    ids.push({ id: BLOG_ID_OFFSET }, { id: PROPERTY_ID_OFFSET });
  }

  return ids;
}

/** Hreflang map for a sitemap entry, limited to locales with real content. */
function localeAlternates(
  baseUrl: string,
  path: string,
  availableLocales: readonly string[] = locales
): MetadataRoute.Sitemap[number]['alternates'] {
  const suffix = path === '/' ? '' : path;
  const languages: Record<string, string> = {
    'x-default': `${baseUrl}/en${suffix}`,
  };
  if (availableLocales.includes('en')) languages.en = `${baseUrl}/en${suffix}`;
  if (availableLocales.includes('fr')) languages.fr = `${baseUrl}/fr${suffix}`;
  return { languages };
}

function staticEntries(baseUrl: string): MetadataRoute.Sitemap {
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

  return entries;
}

function dynamicEntries(baseUrl: string, items: DynamicEntry[]): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];

  // Blog bodies and property descriptions are English-only today. Emitting the
  // French URLs as separate entries creates duplicate-canonical reports because
  // those pages render the English content inside a French shell.
  for (const entry of items) {
    entries.push({
      url: `${baseUrl}/en${entry.path}`,
      lastModified: entry.updatedAt ? new Date(entry.updatedAt) : undefined,
      priority: entry.priority,
      changeFrequency: 'monthly',
      alternates: localeAlternates(baseUrl, entry.path, ['en']),
    });
  }

  return entries;
}

async function blogChunk(baseUrl: string, index: number): Promise<MetadataRoute.Sitemap> {
  const supabase = getSupabase();
  if (!supabase) return [];

  const from = index * DYNAMIC_CHUNK_SIZE;
  try {
    const { data } = await supabase
      .from('newsletters')
      .select('id, slug, updated_at')
      .eq('is_published', true)
      .order('published_at', { ascending: false })
      .range(from, from + DYNAMIC_CHUNK_SIZE - 1);

    const items = (data ?? [])
      .map((post): DynamicEntry | null => {
        const segment = post.slug || post.id;
        return segment
          ? { path: `/blog/${segment}`, updatedAt: post.updated_at, priority: 0.6 }
          : null;
      })
      .filter((item): item is DynamicEntry => item !== null);

    return dynamicEntries(baseUrl, items);
  } catch {
    return [];
  }
}

async function propertyChunk(baseUrl: string, index: number): Promise<MetadataRoute.Sitemap> {
  const supabase = getSupabase();
  if (!supabase) return [];

  const from = index * DYNAMIC_CHUNK_SIZE;
  try {
    const { data } = await supabase
      .from('properties')
      .select('id, updated_at')
      .eq('is_active', true)
      .order('updated_at', { ascending: false })
      .range(from, from + DYNAMIC_CHUNK_SIZE - 1);

    const items = (data ?? [])
      .filter((property) => property.id)
      .map((property) => ({
        path: `/properties/${property.id}`,
        updatedAt: property.updated_at,
        priority: 0.6,
      }));

    return dynamicEntries(baseUrl, items);
  } catch {
    return [];
  }
}

export default async function sitemap({ id }: { id: number | string }): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();
  // Next passes the child id as the string from `/sitemap/<id>.xml`.
  const sitemapId = Number(id);

  if (sitemapId === STATIC_SITEMAP_ID) return staticEntries(baseUrl);
  if (sitemapId >= BLOG_ID_OFFSET && sitemapId < PROPERTY_ID_OFFSET) {
    return blogChunk(baseUrl, sitemapId - BLOG_ID_OFFSET);
  }
  if (sitemapId >= PROPERTY_ID_OFFSET) {
    return propertyChunk(baseUrl, sitemapId - PROPERTY_ID_OFFSET);
  }

  return [];
}
