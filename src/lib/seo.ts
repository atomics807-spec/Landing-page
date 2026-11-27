import type { Metadata } from 'next';

export const SITE_NAME = 'Paraysco Consulting';
export const SITE_LEGAL_NAME = 'Paraysco Consulting Inc.';
export const SITE_LOCALES = ['en', 'fr'] as const;
export type SiteLocale = (typeof SITE_LOCALES)[number];

/** Production canonical host. Overridden by NEXT_PUBLIC_APP_URL (e.g. local dev). */
export const DEFAULT_SITE_URL = 'https://www.parayscoconsulting.com';

/** Resolve the canonical site URL without a trailing slash. */
export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');
}

/**
 * Normalize an internal path so every canonical, link and sitemap entry has the
 * same shape: leading slash, no duplicate slashes, no trailing slash. Query
 * strings and fragments are preserved.
 */
export function normalizePath(path = '/'): string {
  if (!path) return '/';

  const hashIndex = path.indexOf('#');
  const hash = hashIndex >= 0 ? path.slice(hashIndex) : '';
  const withoutHash = hashIndex >= 0 ? path.slice(0, hashIndex) : path;

  const queryIndex = withoutHash.indexOf('?');
  const query = queryIndex >= 0 ? withoutHash.slice(queryIndex) : '';
  const pathname = queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : withoutHash;

  let clean = pathname.replace(/\/{2,}/g, '/');
  if (!clean.startsWith('/')) clean = `/${clean}`;
  clean = clean.replace(/\/+$/, '') || '/';

  return `${clean}${query}${hash}`;
}

/** Locale-prefixed internal path, e.g. `localePath('en', '/about')` -> `/en/about`. */
export function localePath(locale: string, path = '/'): string {
  const clean = normalizePath(path);
  return clean === '/' ? `/${locale}` : `/${locale}${clean}`;
}

/** Absolute canonical URL. The site root always resolves to a locale homepage. */
export function absoluteUrl(path = '/', locale?: string): string {
  const clean = locale ? localePath(locale, path) : normalizePath(path);
  return `${getSiteUrl()}${clean === '/' ? '' : clean}`;
}

/** Canonical URL for a locale-prefixed page. */
export function canonicalUrl(locale: string, path = '/'): string {
  return `${getSiteUrl()}${localePath(locale, path)}`;
}

/**
 * English <-> French reciprocal hreflang map. `x-default` always points at the
 * English variant so Google has a stable fallback for unmatched languages.
 */
export function buildHreflang(path = '/', availableLocales: readonly string[] = SITE_LOCALES) {
  const clean = normalizePath(path);
  const suffix = clean === '/' ? '' : clean;
  const base = getSiteUrl();
  const languages: Record<string, string> = {
    'x-default': `${base}/en${suffix}`,
  };

  if (availableLocales.includes('en')) languages.en = `${base}/en${suffix}`;
  if (availableLocales.includes('fr')) languages.fr = `${base}/fr${suffix}`;

  return { languages };
}

interface BuildMetadataArgs {
  title: string;
  description: string;
  path: string;
  locale: string;
  image?: string;
  type?: 'website' | 'article';
  publishedTime?: string;
  modifiedTime?: string;
  authors?: string[];
  keywords?: string[];
  robots?: Metadata['robots'];
  /** Locale of the canonical document when this URL is a translation fallback. */
  canonicalLocale?: string;
  /** Locales that have real translated content for this path. */
  availableLocales?: readonly string[];
}

/**
 * Standard metadata builder for public pages. Every caller gets a unique,
 * self-referencing canonical plus the reciprocal hreflang cluster, which is the
 * combination Google needs to stop treating locale variants as duplicates.
 */
export function buildMetadata({
  title,
  description,
  path,
  locale,
  image = '/og-image.jpg',
  type = 'website',
  publishedTime,
  modifiedTime,
  authors = [SITE_NAME],
  keywords,
  robots,
  canonicalLocale = locale,
  availableLocales = SITE_LOCALES,
}: BuildMetadataArgs): Metadata {
  const url = canonicalUrl(canonicalLocale, path);
  const hasEnglish = availableLocales.includes('en');
  const hasFrench = availableLocales.includes('fr');

  return {
    title,
    description,
    alternates: {
      canonical: url,
      ...buildHreflang(path, availableLocales),
    },
    robots,
    openGraph: {
      type: type === 'article' ? 'article' : 'website',
      url,
      siteName: SITE_NAME,
      locale: canonicalLocale === 'fr' ? 'fr_FR' : 'en_US',
      ...(hasEnglish && hasFrench
        ? { alternateLocale: canonicalLocale === 'fr' ? ['en_US'] : ['fr_FR'] }
        : {}),
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
      ...(type === 'article' && publishedTime ? { publishedTime } : {}),
      ...(type === 'article' && modifiedTime ? { modifiedTime } : {}),
      ...(type === 'article' && authors ? { authors } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
    ...(keywords?.length ? { keywords } : {}),
  };
}

/** Robots directive for private, app-only surfaces. */
export const noindexRobots: Metadata['robots'] = {
  index: false,
  follow: false,
  googleBot: { index: false, follow: false },
};
