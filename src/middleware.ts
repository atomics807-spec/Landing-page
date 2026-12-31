import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { locales, defaultLocale } from './i18n';
import { getSiteUrl } from './lib/seo';

const intlMiddleware = createMiddleware({
  locales,
  defaultLocale,
  localePrefix: 'always',
  // Metadata owns hreflang. next-intl's default Link header points x-default at
  // the naked root, which is a 308, creating a conflicting alternate signal.
  alternateLinks: false,
  // Paths already carry the locale. A NEXT_LOCALE Set-Cookie on every response
  // forces no-store and prevents ISR/CDN caching of public pages.
  localeCookie: false,
});

const canonicalHost = new URL(getSiteUrl()).host;

/** Top-level routes that must always carry a locale prefix. */
const prefixedRoots = new Set([
  'about', 'services', 'properties', 'blog', 'contact', 'careers', 'team',
  'consultants', 'sourcing', 'products', 'gallery', 'privacy', 'terms',
  'cookies', 'login', 'register', 'forgot-password', 'reset-password',
  'profile', 'subsidiaries',
]);

/**
 * Collapse host and path variants before next-intl runs:
 *  - apex -> www in a single 308 (the domain property in Search Console sees both)
 *  - duplicate slashes -> single slash
 *  - trailing slash -> no trailing slash
 * This keeps every crawlable URL on the exact shape emitted by the sitemap.
 */
export default function middleware(request: NextRequest) {
  const host = request.headers.get('host')?.split(':')[0]?.toLowerCase();
  const apexHost = canonicalHost.replace(/^www\./, '');

  if (host === apexHost && canonicalHost !== apexHost) {
    const url = request.nextUrl.clone();
    url.host = canonicalHost;
    url.protocol = 'https:';
    url.port = '';
    // Collapse apex root straight to the canonical homepage in one hop.
    if (url.pathname === '/') url.pathname = `/${defaultLocale}`;
    return NextResponse.redirect(url, 308);
  }

  const { pathname, search } = request.nextUrl;
  const normalized = pathname.replace(/\/{2,}/g, '/');
  const withoutTrailingSlash = normalized.length > 1 ? normalized.replace(/\/+$/, '') : normalized;

  if (withoutTrailingSlash !== pathname) {
    const url = request.nextUrl.clone();
    url.pathname = withoutTrailingSlash;
    url.search = search;
    return NextResponse.redirect(url, 308);
  }

  // The site has no root document: send / straight to the x-default locale so
  // Search Console never sees a bare-host URL competing with /en.
  if (withoutTrailingSlash === '/') {
    const url = request.nextUrl.clone();
    url.pathname = `/${defaultLocale}`;
    url.search = search;
    return NextResponse.redirect(url, 308);
  }

  const segments = withoutTrailingSlash.split('/').filter(Boolean);
  const first = segments[0];
  const rest = segments.slice(1).join('/');

  // Normalise a case-mismatched locale (/EN/about -> /en/about) in one 308.
  if (first && !(locales as readonly string[]).includes(first) && (locales as readonly string[]).includes(first.toLowerCase())) {
    const url = request.nextUrl.clone();
    url.pathname = `/${first.toLowerCase()}${rest ? `/${rest}` : ''}`;
    url.search = search;
    return NextResponse.redirect(url, 308);
  }

  // Prefixless deep links (/services -> /en/services) get a permanent redirect
  // instead of next-intl's temporary 307, so link equity consolidates.
  if (first && !(locales as readonly string[]).includes(first) && prefixedRoots.has(first)) {
    const url = request.nextUrl.clone();
    url.pathname = `/${defaultLocale}/${segments.join('/')}`;
    url.search = search;
    return NextResponse.redirect(url, 308);
  }

  // Locale-prefixed paths already resolve through the [locale] segment. Pass
  // the locale header without a rewrite so Next can serve the cached page.
  //
  // The header MUST be set on the request (the documented next-intl contract),
  // not on the response. Response headers only reach the browser; they are not
  // visible to `headers()` inside the render. Without the request header every
  // `getTranslations`/`getMessages` call falls through to next-intl's
  // `notFound()`, which 404s the whole locale tree.
  if (first && (locales as readonly string[]).includes(first)) {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-next-intl-locale', first);
    const response = NextResponse.next({ request: { headers: requestHeaders } });

    const privatePrefixes = ['/profile', '/login', '/register', '/forgot-password', '/reset-password'];
    const isPrivate = privatePrefixes.some((prefix) => pathname.startsWith(`/${first}${prefix}`));
    if (request.method === 'GET' && !isPrivate) {
      response.headers.set(
        'Cache-Control',
        'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400'
      );
    }

    return response;
  }

  return intlMiddleware(request);
}

export const config = {
  // Exclude: Next internals, static image/font assets, favicon, API routes,
  // admin panel, and PWA files (service worker, manifest, offline page) that
  // must be served from the root scope without locale redirection.
  matcher: [
    '/((?!_next|_next/static|_next/image|favicon.ico|sitemap\\.xml|robots\\.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|js|css|woff2?|ttf|otf|webmanifest|html|xml)$|api|admin|auth/callback|static|sw\\.js|offline\\.html|manifest\\.webmanifest).*)',
  ],
};
