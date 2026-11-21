import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { buildMetadata } from '@/lib/seo';
import { breadcrumbNode, graph, webPageNode } from '@/lib/structured-data';
import { Breadcrumbs, JsonLd } from '@/components/seo';
import SourcingClientPage from './client-page';

interface SourcingPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: SourcingPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta.sourcing' });

  return buildMetadata({
    title: t('title'),
    description: t('description'),
    path: '/sourcing',
    locale,
  });
}

export default async function SourcingPage({ params }: SourcingPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: 'meta.sourcing' });
  const tNav = await getTranslations({ locale, namespace: 'navigation' });
  const crumbs = [{ name: tNav('sourcing'), path: '/sourcing' }];

  const schema = graph([
    webPageNode({
      locale,
      path: '/sourcing',
      title: t('title'),
      description: t('description'),
      type: 'WebPage',
    }),
    breadcrumbNode(locale, crumbs),
  ]);

  return (
    <>
      <JsonLd data={schema} />
      <div className="container mx-auto px-4 pt-6">
        <Breadcrumbs locale={locale} items={crumbs} homeLabel={tNav('home')} />
      </div>
      <SourcingClientPage />
    </>
  );
}
