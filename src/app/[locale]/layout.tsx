import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { locales, type Locale } from '@/i18n';
import { Header, Footer } from '@/components/layout';
import { cn } from '@/lib/utils';
import { CookieConsent } from '@/components/cookie-consent';
import { JsonLd } from '@/components/seo';
import { graph, organizationNode, webSiteNode } from '@/lib/structured-data';

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

interface LocaleLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

export default async function LocaleLayout({
  children,
  params,
}: LocaleLayoutProps) {
  const { locale } = await params;

  if (!locales.includes(locale as Locale)) {
    notFound();
  }

  setRequestLocale(locale);

  const messages = await getMessages();
  const siteGraph = graph([organizationNode(locale), webSiteNode(locale)]);

  return (
    <div className={cn('min-h-screen flex flex-col')}>
      <NextIntlClientProvider locale={locale} messages={messages}>
        <JsonLd data={siteGraph} />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[100] focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-primary-700 focus:shadow-lg"
        >
          Skip to content
        </a>
        <Header locale={locale as Locale} />
        <main id="main-content" className="flex-1 pt-28">
          {children}
        </main>
        <Footer locale={locale as Locale} />
        <CookieConsent locale={locale} />
      </NextIntlClientProvider>
    </div>
  );
}
