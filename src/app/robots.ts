import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/seo';
import { locales } from '@/i18n';

// App-only, non-indexable surfaces. Anything under these roots must never
// appear in search results (auth sessions, APIs, admin panel, uploads).
// Locale-scoped auth/profile routes are listed explicitly per language so every
// translated variant of the private surface is blocked too.

const privateRoots = ['/admin/', '/api/', '/auth/'];

const localePrivatePaths = locales.flatMap((locale) => [
  `/${locale}/login`,
  `/${locale}/register`,
  `/${locale}/forgot-password`,
  `/${locale}/profile`,
]);

/**
 * Google's AI features (AI Overviews, AI Mode) are served by normal Googlebot
 * and use the same ranking/indexing systems as Search, so no special file or
 * directive is needed for them. `Google-Extended` only controls Gemini training
 * and grounding; allowing it here keeps the content eligible for those surfaces.
 * The other agents are named so third-party answer engines get an unambiguous
 * permission signal instead of inheriting a blanket block.
 */
const answerEngineCrawlers = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-Web',
  'anthropic-ai',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'GoogleOther',
  'Applebot',
  'Applebot-Extended',
  'Bingbot',
  'CCBot',
  'meta-externalagent',
  'Amazonbot',
];

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();

  return {
    rules: [
      // Answer engines and AI search: full access to public content.
      {
        userAgent: answerEngineCrawlers,
        allow: '/',
        disallow: privateRoots,
      },
      {
        userAgent: '*',
        allow: '/',
        // `/_next/` must NOT be disallowed - it is first-party app tooling,
        // not an indexable surface.
        disallow: [...privateRoots, ...localePrivatePaths],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
