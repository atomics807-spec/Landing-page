import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { buildMetadata } from '@/lib/seo';
import { breadcrumbNode, graph, webPageNode } from '@/lib/structured-data';
import { Breadcrumbs, JsonLd } from '@/components/seo';
import ContactClientPage from './client-page';

interface ContactPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: ContactPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta.contact' });

  return buildMetadata({
    title: t('title'),
    description: t('description'),
    path: '/contact',
    locale,
  });
}

export default async function ContactPage({ params }: ContactPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: 'meta.contact' });
  const tNav = await getTranslations({ locale, namespace: 'navigation' });
  const crumbs = [{ name: tNav('contact'), path: '/contact' }];

  const schema = graph([
    webPageNode({
      locale,
      path: '/contact',
      title: t('title'),
      description: t('description'),
      type: 'ContactPage',
    }),
    breadcrumbNode(locale, crumbs),
  ]);

  return (
    <>
      <JsonLd data={schema} />
      <div className="container mx-auto px-4 pt-6">
        <Breadcrumbs locale={locale} items={crumbs} homeLabel={tNav('home')} />
      </div>
      <ContactClientPage />
    </>
  );
}
