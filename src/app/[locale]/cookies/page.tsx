import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { buildMetadata } from '@/lib/seo';
import { breadcrumbNode, graph, webPageNode } from '@/lib/structured-data';
import { Breadcrumbs, JsonLd } from '@/components/seo';

interface CookiesPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: CookiesPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta.cookies' });

  return buildMetadata({
    title: t('title'),
    description: t('description'),
    path: '/cookies',
    locale,
  });
}

export default async function CookiesPage({ params }: CookiesPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('cookies');
  const tMeta = await getTranslations({ locale, namespace: 'meta.cookies' });
  const tNav = await getTranslations({ locale, namespace: 'navigation' });
  const crumbs = [{ name: t('title'), path: '/cookies' }];
  const schema = graph([
    webPageNode({
      locale,
      path: '/cookies',
      title: tMeta('title'),
      description: tMeta('description'),
    }),
    breadcrumbNode(locale, crumbs),
  ]);

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 py-20">
      <JsonLd data={schema} />
      <div className="container mx-auto px-4 max-w-4xl">
        <Breadcrumbs locale={locale} items={crumbs} homeLabel={tNav('home')} className="mb-6" />
        <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-8">{t('title')}</h1>
        <p className="text-gray-500 mb-8">{t('lastUpdated')}</p>
        
        <div className="prose dark:prose-invert max-w-none space-y-6">
          <section>
            <h2 className="text-2xl font-semibold mb-4">{t('section1.title')}</h2>
            <p className="text-gray-600 dark:text-gray-300">{t('section1.content')}</p>
          </section>
          
          <section>
            <h2 className="text-2xl font-semibold mb-4">{t('section2.title')}</h2>
            <p className="text-gray-600 dark:text-gray-300">{t('section2.content')}</p>
          </section>
          
          <section>
            <h2 className="text-2xl font-semibold mb-4">{t('section3.title')}</h2>
            <p className="text-gray-600 dark:text-gray-300">{t('section3.content')}</p>
          </section>
          
          <section>
            <h2 className="text-2xl font-semibold mb-4">{t('section4.title')}</h2>
            <p className="text-gray-600 dark:text-gray-300">{t('section4.content')}</p>
          </section>
          
          <section>
            <h2 className="text-2xl font-semibold mb-4">{t('section5.title')}</h2>
            <p className="text-gray-600 dark:text-gray-300">{t('section5.content')}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
