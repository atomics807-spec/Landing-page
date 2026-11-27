import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { createPublicClient as createClient } from '@/lib/supabase/public';
import { buildMetadata } from '@/lib/seo';
import {
  breadcrumbNode,
  graph,
  realEstateListingNode,
  webPageNode,
} from '@/lib/structured-data';
import { Breadcrumbs, JsonLd, RelatedLinks } from '@/components/seo';
import PropertyDetailClientPage from './client-page';
import { normalizeProperty, type Property } from '@/lib/properties';

export const revalidate = 3600;

// Property descriptions are authored in English only. French detail URLs
// canonicalise to the English listing instead of competing as duplicates.
const CONTENT_LOCALE = 'en';

interface PropertyDetailPageProps {
  params: Promise<{ locale: string; id: string }>;
}

async function getProperty(id: string): Promise<Property | null> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from('properties')
      .select('*')
      .eq('id', id)
      .eq('is_active', true)
      .maybeSingle();
    return data ? normalizeProperty(data as Partial<Property>) : null;
  } catch {
    return null;
  }
}

async function getRelatedProperties(id: string, limit = 3) {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from('properties')
      .select('id, title, location, price, currency, images')
      .eq('is_active', true)
      .neq('id', id)
      .order('created_at', { ascending: false })
      .limit(limit);
    return data ?? [];
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: PropertyDetailPageProps): Promise<Metadata> {
  const { locale, id } = await params;

  const property = await getProperty(id);
  if (!property) return {};

  const title = property.title;
  const description = property.description?.slice(0, 160) || `${property.title} in ${property.location}`;

  return buildMetadata({
    title: `${title} | Paraysco Consulting`,
    description,
    path: `/properties/${id}`,
    locale,
    canonicalLocale: CONTENT_LOCALE,
    availableLocales: [CONTENT_LOCALE],
    image: property.images?.[0] || '/og-image.jpg',
  });
}

export default async function PropertyDetailPage({ params }: PropertyDetailPageProps) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const property = await getProperty(id);
  if (!property) notFound();

  const tNav = await getTranslations({ locale, namespace: 'navigation' });
  const tServices = await getTranslations({ locale, namespace: 'services' });
  const related = await getRelatedProperties(id);
  const path = `/properties/${id}`;

  const crumbs = [
    { name: tNav('properties'), path: '/properties' },
    { name: property.title, path },
  ];

  const schema = graph([
    webPageNode({
      locale: CONTENT_LOCALE,
      path,
      title: property.title,
      description: property.description?.slice(0, 160) || property.title,
      type: 'ItemPage',
    }),
    realEstateListingNode({ locale: CONTENT_LOCALE, path, property }),
    breadcrumbNode(CONTENT_LOCALE, crumbs),
  ]);

  const relatedLinks = [
    ...related.map((item) => ({
      title: item.title,
      description: item.location,
      path: `/properties/${item.id}`,
    })),
    { title: tServices('title'), path: '/services' },
    { title: tNav('sourcing'), description: tNav('sourcingDescription'), path: '/sourcing' },
    { title: tNav('contact'), description: tNav('contactDescription'), path: '/contact' },
  ];

  return (
    <>
      <JsonLd data={schema} />
      <div className="container mx-auto px-4 pt-6">
        <Breadcrumbs locale={locale} items={crumbs} homeLabel={tNav('home')} />
      </div>
      <article>
        <PropertyDetailClientPage locale={locale} id={id} initialProperty={property} />
      </article>
      <RelatedLinks
        locale={locale}
        heading={locale === 'fr' ? 'Autres biens et ressources' : 'More properties and resources'}
        intro={
          locale === 'fr'
            ? "Comparez avec d'autres biens actifs et découvrez les services qui accompagnent l'achat ou la location."
            : 'Compare other active listings and explore the services that support a purchase or lease.'
        }
        links={relatedLinks}
        className="py-20 bg-gray-50 dark:bg-gray-800/40"
      />
    </>
  );
}
