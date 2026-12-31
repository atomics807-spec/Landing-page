import { getRequestConfig } from 'next-intl/server';
import { notFound } from 'next/navigation';
 
export const locales = ['en', 'fr'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';
 
export default getRequestConfig(async ({ requestLocale }) => {
  // A missing locale means the request carried no locale at all (the middleware
  // did not run, or a render pass with no layout context). Falling back to the
  // default locale keeps the page rendering instead of turning a missing
  // request header into a site-wide 404.
  const locale = (await requestLocale) ?? defaultLocale;

  // Validate that the incoming `locale` parameter is valid
  if (!locales.includes(locale as Locale)) notFound();
 
  return {
    locale,
    messages: (await import(`./messages/${locale}.json`)).default,
  };
});
