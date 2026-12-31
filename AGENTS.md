# Paraysco Consulting — Project Notes

## PWA System (added 2026-08)

The app is a production-installable PWA. Key files:

- `public/manifest.webmanifest` — Web App Manifest (name, short_name, scope `/`,
  start_url `/?source=pwa`, standalone display, theme_color `#0d9488`,
  192/512 any + maskable icons, app shortcuts). Linked via Metadata API
  `manifest` field in `src/app/layout.tsx`.
- `public/sw.js` — hand-written service worker (no PWA library). Strategies:
  precache offline fallback + icons at install; network-first for navigations
  with `/offline.html` fallback; stale-while-revalidate for same-origin static
  assets (`_next/static`, js/css/fonts/images); network-only for cross-origin
  (Supabase, Resend, analytics). Versioned via `SW_CACHE_VERSION`.
- `public/offline.html` — standalone offline fallback page.
- `src/components/providers/pwa-provider.tsx` — React context: registers
  `/sw.js`, captures `beforeinstallprompt`, detects standalone/installed via
  `display-mode: standalone` + iOS `navigator.standalone`, handles
  `appinstalled`. Exposes `usePWA()` (`canInstall`, `isInstalled`, `isReady`,
  `promptInstall`). Wrapped in root layout.
- `src/components/pwa/install-app-button.tsx` — install button. Auto-hides when
  installed or when prompt unavailable; shows "Installing…" then "Installed".
  Used in `src/components/layout/header.tsx` (desktop + mobile menu).
- `scripts/generate-pwa-icons.py` — regenerates all icons from `public/logo.png`
  (requires Pillow). Run: `python3 scripts/generate-pwa-icons.py`.

### Critical: next-intl middleware matcher

`src/middleware.ts` matcher MUST exclude `sw.js`, `manifest.webmanifest`,
`offline.html`, and `.js`/`.webmanifest`/`.html` extensions. Otherwise
next-intl redirects `/sw.js` → `/en/sw.js`, breaking SW root scope and
installability.

### next.config.js headers

Sets `Content-Type: application/javascript` + `Cache-Control: no-store` +
`Service-Worker-Allowed: /` on `/sw.js`; `application/manifest+json` on the
manifest; plus HSTS/X-Content-Type-Options/X-Frame-Options/Referrer-Policy
security headers on all routes.

### Build/verify

- `npx tsc --noEmit` — type-check (passes)
- `npx next build` then `npx next start` — production build
- Installability requires HTTPS in prod (localhost is a secure context for dev).
- Supabase env vars (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
  must be set or the homepage throws a client error (pre-existing, unrelated to
  PWA).

## Mobile performance (LCP) notes — 2026-09

Mobile LCP was 12.4s. Root causes fixed:

1. **Hero LCP image** (`src/components/home/hero-section.tsx`) was an external
   `i0.wp.com` JPEG loaded with `loading="lazy"`. Now `public/hero-consulting.jpg`
   served via `next/image` with `fill`, `priority`, `fetchPriority="high"`,
   `sizes="(max-width: 1024px) 100vw, 50vw"`, and no lazy loading. next/image
   emits its own responsive `<link rel="preload" as="image">` — do NOT also add a
   manual raw-URL preload or the browser downloads twice.
   `next.config.js` sets `images.formats: ['image/avif','image/webp']`; AVIF cuts
   the hero from ~125 KB to ~34 KB.
2. **ThemeProvider** wrapped all children in `visibility:hidden` until `mounted`
   (after hydration) — this delayed every page's first paint. Replaced with a
   tiny blocking `<head>` script in `src/app/layout.tsx` that applies
   `classList.toggle('dark', …)` before paint; the provider only reads that class.
3. **Above-the-fold animation** was Framer Motion (opacity:0 until JS ran) in the
   hero. Replaced with CSS classes `.animate-fade-up` / `.animate-delay-*` in
   `globals.css`. Header dropdown/mobile-menu animations converted to CSS
   transitions (grid-rows trick for the mobile menu); header + statistics no
   longer import framer-motion.
4. **Leaflet** (`src/components/ui/map.tsx`) was appended to `<head>` on mount
   for a below-the-fold map. Now loads via `IntersectionObserver` + idle callback.
5. `next.config.js` uses `experimental.optimizePackageImports` for
   `lucide-react` / `framer-motion`.

## Google Analytics

GA4 is loaded with `@next/third-parties/google` (`<GoogleAnalytics gaId="G-N03DYCXW2X" />`)
in `src/app/layout.tsx`. The earlier hand-rolled loader pointed at
`https://googletagmanager.com` (a 404 — must be
`https://www.googletagmanager.com/gtag/js?id=…`). Measurement ID: `G-N03DYCXW2X`.

## Known build gotcha

`src/app/api/contact/route.ts` used to `new Resend(process.env.RESEND_API_KEY)`
at module scope, which throws during `next build` page-data collection when the
key is unset. It now builds the client lazily and returns 503 if unconfigured.
`npm ci` fails on this repo (lockfile out of sync); use `npm install`.

## Mobile PageSpeed: LCP is JS-driven, not font- or image-driven (2026-09)

Measured with Lighthouse mobile (simulate throttling) on `next start`:

| Scenario | FCP | LCP | Score |
|---|---|---|---|
| Baseline | 1.1s | 4.9s | 70-72 |
| Fonts blocked (`--blocked-url-patterns='*.woff2'`) | 1.8s | 4.8s | 80 |
| **All JS chunks blocked** (`*/_next/static/chunks/*`) | 0.9s | **2.5s** | **98** |

The LCP element is always the header announcement bar
(`navigation.announcement`, "Building Sustainable Partnerships ..."). Its LCP
breakdown is TTFB ~460ms + **render delay ~4.4s**, with Load Delay/Load Time 0.

Conclusion: the render delay is **main-thread blocking during hydration**, not
fonts or images. Font blocking barely moves LCP (4.9s -> 4.8s); removing all JS
drops it to 2.5s. `bootup-time` puts ~840ms in chunk `1255`, ~350ms in
`4bd1b696` (react-dom), ~250ms in gtag. Long tasks cluster at 0.9-1.6s.

So the remaining lever is reducing initial JS/hydration, e.g.:
- Server-render above-the-fold content and defer/remove client components that
  are not needed for the first paint (header already SSRs the text).
- `next/dynamic` for below-the-fold client sections, or convert them to RSC.
- gtag/GTM is loaded eagerly (third-party blocking 140ms + long tasks at
  ~5.8s); consider loading after interaction/idle.

Removing Framer Motion from the initial bundle (home sections + header
`user-menu`) cut First Load JS for `/[locale]` from 264 kB to 226 kB, but LCP
stayed ~4.9s, confirming hydration cost is spread across React + app JS rather
than the animation library alone.

## Mobile PageSpeed: green 90+ (2026-09)

Reached **91-95** (was 74) on mobile Lighthouse. LCP 7.4s -> 2.8-3.3s,
TBT -> 80-140ms, CLS 0, unused JS eliminated, render-blocking eliminated.

Highest-impact fixes, in rough order of payoff:

1. **`clients.claim()` self-reload bug (biggest LCP win).** `public/sw.js` calls
   `skipWaiting()` + `clients.claim()` on install, which fires
   `controllerchange`. `pwa-provider.tsx` reloaded the page on every
   `controllerchange`, so a first-ever visit reloaded itself mid-load and
   re-inflated LCP. Now the reload listener is only attached when
   `navigator.serviceWorker.controller` already existed (i.e. a genuine
   update). Never reload when there was no prior controller.
2. **zod was in the shared `cn()` module.** `src/lib/utils.ts` imported zod for
   its form schemas, and ~25 components import `cn`, so zod (~74 KB) landed in
   the home page's initial JS. Schemas moved to `src/lib/validations.ts`.
   First Load JS for `/[locale]`: 156 kB -> 143 kB.
3. **Deferred everything non-critical** so it stays out of the load window:
   Vercel Analytics/SpeedInsights (`deferred-vitals.tsx`, after load + idle),
   GA (`deferred-analytics.tsx`, interaction or 6s), service-worker
   registration (after `load`), cookie banner (interaction or 4s - its fixed
   full-width text can otherwise become the mobile LCP element), header auth
   check (interaction / auth-cookie hint).
4. **Removed `backdrop-blur` from the fixed header.** It forces a compositing
   layer that costs paint work; `bg-white/95` looks effectively the same.
   Worth ~TBT 200ms -> 160ms.
5. **Reveal animations via one `RevealObserver`** instead of per-element client
   islands, so the animation runtime never ships. The hidden state is gated on
   a `.js` class set by the inline head script, so content stays visible if JS
   fails.

Also tried and reverted (kept here so they aren't re-attempted):
`display: optional` fonts (no gain), modern `browserslist` targets (no legacy
JS reduction), `experimental.inlineCss` (grew HTML 154->364 kB), lazy-loading
the below-fold home client islands (raised First Load JS).

Remaining known items (not blocking green): legacy-JS ~11 KB in chunk `1255`
(React internals, not app code); sitewide CSP blocks
`/_vercel/insights/script.js` in prod (logged console error, should be allowed
or the component dropped).

## Mobile audit - round 2 (metadata, a11y, link text)

- **Streaming metadata hid the description from Lighthouse.** Next 15.2+ streams
  metadata into `<body>` for non-bot user agents and relies on React to hoist it
  into `<head>` client-side; only user agents matching `htmlLimitedBots` get a
  blocking response with the tags already in `<head>`. Lighthouse is not on that
  list, so its raw-HTML read saw no description. Fix: `htmlLimitedBots: /./` in
  `next.config.js`, which disables streaming for every client. Metadata here only
  reads already-loaded translations, so the TTFB cost is negligible. Live DOM
  (and therefore Googlebot) always showed the tags correctly, so this is a tool
  false positive, not an SEO defect.
- **`CTASection` was a server component imported by two client pages.**
  `/en/about` and `/en/services` both returned 500 (`getTranslations is not
  supported in Client Components`). Rendered it from the server page instead -
  `about/page.tsx` and `services/page.tsx` - and removed it from the client
  pages. Keep `CTASection` server-side: it is a below-fold section and pulling
  it into the client graph also drags `next-intl/server` along.
- **`aria-hidden` mobile menu now also `inert`.** The menu is collapsed with
  `grid-rows-[0fr]`, so its links stayed tabbable while hidden. `inert` removes
  them from the tab order and the a11y tree together.
- **Descriptive link text.** The subcompany cards each read "Learn More"; a
  `sr-only` span now names the company.
- After these: home mobile perf 94-96, SEO 100, a11y 100; `/about` and
  `/services` 92-93 perf, SEO 100. Remaining best-practices ding is the Vercel
  analytics 404/MIME console error, which only occurs locally.

## `next/image` `fill` needs a positioned wrapper

Commit `5bf1544` converted several `<img>` tags to `<Image fill>` for LCP. `fill`
sets `position: absolute`, so the image sizes and positions against its nearest
*positioned* ancestor. If the wrapper has no `relative`, that ancestor is the
viewport and the image explodes to full-screen below the header.

`/en/about` was missed (the home hero/founder/about-section wrappers were all
given `relative`, the About page one was not). Fix was `relative` on the
`aspect-[3/4]` wrapper. When converting an image to `fill`, always add `relative`
to the immediate wrapper; `fill` also already implies `w-full h-full`, so those
classes and any viewport-relative `sizes` hint are redundant.

Also note `/en/about` has a pre-existing `color-contrast` finding on
`text-primary-100` (a11y 96, still green).

## Subsidiary company landing pages (2026-10)

Each subsidiary now has a logo and a dedicated landing page.

- `src/lib/subsidiaries.ts` is the single source of truth: `key` (matches the
  `subcompanies` / `subsidiaries` translation namespaces), `slug`, `logo`,
  `icon` and a `brand` block (Tailwind gradient + hex accent). The brand classes
  are written as literals so Tailwind's content scanner keeps them; accent
  colours are sampled from each logo (Express navy/gold, Elohim navy/sky, House
  Of Pat lavender).
- Logos live in `public/subcompanies/{paraysco-express,elohim-azar,house-of-pat}.jpg`.
  They were supplied with light backgrounds, so the cards render them on a
  tinted plate (`brand.accentSoftBg`) rather than a dark gradient.
- `src/app/[locale]/subsidiaries/[slug]/page.tsx` is a server component:
  `generateStaticParams` prerenders all three (SSG, 478 B / 111 kB), `notFound()`
  on an unknown slug, per-page `generateMetadata` with canonical + hreflang +
  OpenGraph, and an `Organization` JSON-LD block. Sections: hero with logo plate,
  About, Services, Why Choose Us, Other Companies, CTA. `RevealObserver` is
  mounted here too so the `.reveal` wrappers animate on this page (it is normally
  mounted by the home page only).
- `SubcompaniesSection` and the footer now link to `/${locale}/subsidiaries/<slug>`;
  the sitemap emits the three routes for every locale. The footer grid was widened
  from `lg:grid-cols-5` to `lg:grid-cols-3 xl:grid-cols-6` to fit the new
  "Subsidiary Companies" column.
- When adding a company: append to `subsidiaries`, add `subsidiaries.<key>`
  (tagline/heroSubtitle/about/services/highlights) and
  `meta.subsidiaries.<key>` to both message files. `next build` prerenders it
  automatically.

## SEO, crawl architecture and AI-search readiness (2026-11)

Canonical host is `https://www.parayscoconsulting.com`. There is no root
document: `/` 308s to `/en`, and every public page is locale-prefixed.

- `src/lib/seo.ts` is the single source for `SITE_NAME`, `getSiteUrl()`,
  `normalizePath()`, `localePath()`, `canonicalUrl()` and `buildMetadata()`.
  `buildMetadata()` emits a self-referencing canonical plus reciprocal
  `en`/`fr`/`x-default` hreflang. Use it for every public page; do not hand-roll
  `alternates`.
- `next.config.js` pins `trailingSlash: false` and redirects legacy entry points
  (`/index.html`, `/home`) in one 308. `src/middleware.ts` collapses apex→www,
  duplicate/trailing slashes, case-mismatched locales and prefixless roots
  (`/services` → `/en/services`) before next-intl. Keep new top-level routes in
  `prefixedRoots`.
- `src/lib/structured-data.ts` holds the entity graph. `[locale]/layout.tsx`
  emits `Organization` + `ProfessionalService` and `WebSite` once per locale.
  Pages emit their own `WebPage`/`AboutPage`/`CollectionPage`/`ItemPage`,
  `BreadcrumbList`, and `Service`/`Product`/`RealEstateListing`/`BlogPosting`.
  Use `graph([...])` and `JsonLd`; never inline a second `ld+json` script.
- `src/components/seo/` contains server-rendered `Breadcrumbs`, `FaqAccordion`,
  `RelatedLinks` and `JsonLd`. `FaqAccordion` uses native `<details>` so the
  answers are in the initial HTML. FAQ content lives in `src/lib/faqs.ts` and is
  shared by the visible block and `FAQPage` schema.
- `src/app/sitemap.ts` lists only routes that return 200 and carry a canonical
  (no naked root, no auth/profile/admin, no redirecting URLs). It reads
  published posts and active properties from Supabase at request time.
  `src/app/robots.ts` disallows private roots and names AI/search crawlers.
- Blog and property listings are server-rendered with initial data
  (`initialPosts` / `initialProperties`) so article/listing links exist in the
  HTML. Blog UUID URLs 308 to their slug. Keep the client fetch only as a
  fallback for an empty payload.
- `public/llms.txt` was removed deliberately: Google does not use it. Google's
  AI Overviews/AI Mode use normal Googlebot and the same ranking systems;
  `Google-Extended` only controls Gemini training/grounding. Keep content
  indexable and snippet-eligible (`max-snippet:-1`, `max-image-preview:large`).
  FAQ rich results are limited to authoritative government/health sites and
  HowTo rich results are retired, so those schemas are for machine readability,
  not guaranteed Google SERP features.
- Cloudflare may inject a managed `robots.txt` that blocks GPTBot/ClaudeBot/
  Google-Extended/CCBot before the origin route runs. If production
  `robots.txt` differs from `src/app/robots.ts`, disable the Cloudflare managed
  robots.txt (or allow those agents) in the Cloudflare dashboard.

Verify with `npx tsc --noEmit`, `npm run build`, then `npm start` and check
canonicals, sitemap URLs (all 200), redirect status codes (308), and JSON-LD
blocks.

## OUTAGE: every locale route 404'd in production (2026-12)

Symptom: `https://parayscoconsulting.com` and `www` 308'd to `/en` as usual,
then `/en`, `/fr` and every `/[locale]/*` page returned **404** with an empty
`<html id="__next_error__">` body. `/admin`, `/sitemap.xml`, `/robots.txt` and
static files were fine. Regression introduced by `321f78f` (the commit that
added the chunked sitemap and the middleware short-circuit).

Cause: `src/middleware.ts` handled locale-prefixed paths itself instead of
calling `intlMiddleware`, and published the locale as a **response** header:

```ts
const response = NextResponse.next();
response.headers.set('x-next-intl-locale', first);   // WRONG
```

next-intl resolves the request locale from the **request** header
`x-next-intl-locale` (`dist/server/react-server/RequestLocale.js`) or from
`setRequestLocale()`. The response header is only visible to the browser, so on
Vercel every `getTranslations` / `getMessages` call fell through to
`notFound()` in `src/i18n.ts` and 404'd the whole locale tree (the 9
`NEXT_HTTP_ERROR_FALLBACK;404` digests in the HTML are those throws).

It "worked" locally only by accident: the Next.js Node server merges
middleware **response** headers into the request headers, so `headers()` saw the
locale. Vercel's Edge runtime does not, so the bug was invisible in `next dev`
and `next start`. `setRequestLocale()` in `[locale]/layout.tsx` is not enough —
it is a per-render React `cache()` value, and metadata generation runs in a
separate pass that never sees it.

Fix (three parts, keep all of them):
1. Middleware sets the locale on the **request**: build a copy of
   `request.headers`, `set('x-next-intl-locale', locale)`, then
   `NextResponse.next({ request: { headers } })`. This is next-intl's own
   contract and works on both runtimes.
2. `src/i18n.ts` falls back to `defaultLocale` when `requestLocale` is missing
   instead of `notFound()`, so a missing header degrades to English rather than
   404ing the site. An unsupported locale still 404s.
3. `[locale]/layout.tsx` passes `locale` to `NextIntlClientProvider` so client
   components do not need to resolve it.

Do NOT put `Cache-Control` in those request headers — only the locale.

Reproduce/verify the regression without deploying: comment out
`requestHeaders.set('x-next-intl-locale', ...)` and load `/en`. Before the fix
that returns 404 + `__next_error__`; after it, the page still renders (English)
thanks to the `defaultLocale` fallback. `next dev` alone will NOT show the
original bug, because of the Node-server header merge.

Two related traps found while auditing:
- `src/app/sitemap.ts` uses `generateSitemaps()` but Next still needs
  `src/app/sitemap.xml/route.ts` to serve the `/sitemap.xml` index. Deleting
  the route handler makes `/sitemap.xml` 404 (the request falls through to
  `[locale]` with `locale="sitemap.xml"`). Next prints a dev-only
  "Duplicate page detected" warning for the pair; the route handler wins and
  that is the intended setup.
- `/de/about` (unknown 2-letter locale) 307s to `/en/de/about` → 404, because
  next-intl prepends the default locale instead of replacing the bad one.
  Pre-existing; only affects made-up locale prefixes.
