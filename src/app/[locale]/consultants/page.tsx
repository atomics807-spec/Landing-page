import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { buildMetadata } from '@/lib/seo';
import { breadcrumbNode, graph, webPageNode } from '@/lib/structured-data';
import { Breadcrumbs, JsonLd } from '@/components/seo';
import ConsultantsClientPage from './client-page';

interface ConsultantsPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: ConsultantsPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta.consultants' });

  return buildMetadata({
    title: t('title'),
    description: t('description'),
    path: '/consultants',
    locale,
  });
}

export default async function ConsultantsPage({ params }: ConsultantsPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: 'meta.consultants' });
  const tNav = await getTranslations({ locale, namespace: 'navigation' });
  const crumbs = [{ name: tNav('consultants'), path: '/consultants' }];

  const schema = graph([
    webPageNode({
      locale,
      path: '/consultants',
      title: t('title'),
      description: t('description'),
      type: 'CollectionPage',
    }),
    breadcrumbNode(locale, crumbs),
  ]);

  return (
    <>
      <JsonLd data={schema} />
      <div className="container mx-auto px-4 pt-6">
        <Breadcrumbs locale={locale} items={crumbs} homeLabel={tNav('home')} />
      </div>
      <ConsultantsClientPage />
    </>
  );
}
