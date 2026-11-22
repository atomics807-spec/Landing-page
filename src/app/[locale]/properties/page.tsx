import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { createPublicClient as createClient } from '@/lib/supabase/public';
import { buildMetadata } from '@/lib/seo';
import {
  breadcrumbNode,
  graph,
  webPageNode,
} from '@/lib/structured-data';
import { Breadcrumbs, JsonLd, RelatedLinks } from '@/components/seo';
import PropertiesClientPage from './client-page';
import { normalizeProperty, type Property } from '@/lib/properties';

export const revalidate = 3600;

interface PropertiesPageProps {
  params: Promise<{ locale: string }>;
}

async function getProperties(): Promise<Property[]> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from('properties')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(24);
    return (data ?? []).map((row) => normalizeProperty(row as Partial<Property>));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: PropertiesPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta.properties' });

  return buildMetadata({
    title: t('title'),
    description: t('description'),
    path: '/properties',
    locale,
  });
}

export default async function PropertiesPage({ params }: PropertiesPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const properties = await getProperties();
  const tMeta = await getTranslations({ locale, namespace: 'meta.properties' });
  const tNav = await getTranslations({ locale, namespace: 'navigation' });
  const tServices = await getTranslations({ locale, namespace: 'services' });
  const crumbs = [{ name: tNav('properties'), path: '/properties' }];

  const schema = graph([
    webPageNode({
      locale,
      path: '/properties',
      title: tMeta('title'),
      description: tMeta('description'),
      type: 'CollectionPage',
    }),
    breadcrumbNode(locale, crumbs),
    {
      '@type': 'ItemList',
      name: tMeta('title'),
      numberOfItems: properties.length,
      itemListElement: properties.map((property, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `${process.env.NEXT_PUBLIC_APP_URL || 'https://www.parayscoconsulting.com'}/${locale}/properties/${property.id}`,
        item: {
          '@type': 'RealEstateListing',
          name: property.title,
          description: property.description?.slice(0, 300) || undefined,
          image: property.images?.[0] || undefined,
          address: { '@type': 'PostalAddress', addressLocality: property.location, addressCountry: 'CM' },
        },
      })),
    },
  ]);

  return (
    <>
      <JsonLd data={schema} />
      <div className="container mx-auto px-4 pt-6">
        <Breadcrumbs locale={locale} items={crumbs} homeLabel={tNav('home')} />
      </div>
      <PropertiesClientPage initialProperties={properties} />
      <RelatedLinks
        locale={locale}
        heading={locale === 'fr' ? 'Services et ressources associés' : 'Related services and resources'}
        intro={
          locale === 'fr'
            ? "Découvrez les services qui accompagnent chaque transaction immobilière, ainsi que les analyses et la prise de contact."
            : 'Explore the services that support each property transaction, plus the latest analysis and the contact page.'
        }
        links={[
          { title: tServices('title'), path: '/services' },
          { title: tNav('sourcing'), description: tNav('sourcingDescription'), path: '/sourcing' },
          { title: tNav('blog'), description: tNav('blogDescription'), path: '/blog' },
          { title: tNav('contact'), description: tNav('contactDescription'), path: '/contact' },
        ]}
        className="py-20 bg-white dark:bg-gray-900"
      />
    </>
  );
}
