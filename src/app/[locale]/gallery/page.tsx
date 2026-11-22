import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { createPublicClient as createClient } from '@/lib/supabase/public';
import { buildMetadata, canonicalUrl } from '@/lib/seo';
import { breadcrumbNode, graph, webPageNode } from '@/lib/structured-data';
import { Breadcrumbs, JsonLd, RelatedLinks } from '@/components/seo';
import GalleryClientPage from './client-page';

export const revalidate = 3600;

interface GalleryPageProps {
  params: Promise<{ locale: string }>;
}

interface GalleryRow {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  image_url: string;
  sort_order: number;
}

async function getGalleryItems(): Promise<GalleryRow[]> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from('gallery_images')
      .select('id, title, description, category, image_url, sort_order')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })
      .limit(24);
    return (data ?? []) as GalleryRow[];
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: GalleryPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta.gallery' });

  return buildMetadata({
    title: t('title'),
    description: t('description'),
    path: '/gallery',
    locale,
  });
}

export default async function GalleryPage({ params }: GalleryPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const items = await getGalleryItems();
  const t = await getTranslations({ locale, namespace: 'meta.gallery' });
  const tNav = await getTranslations({ locale, namespace: 'navigation' });
  const tServices = await getTranslations({ locale, namespace: 'services' });
  const crumbs = [{ name: tNav('gallery'), path: '/gallery' }];

  const schema = graph([
    webPageNode({
      locale,
      path: '/gallery',
      title: t('title'),
      description: t('description'),
      type: 'CollectionPage',
    }),
    breadcrumbNode(locale, crumbs),
    {
      '@type': 'ImageGallery',
      name: t('title'),
      description: t('description'),
      image: items.map((item) => ({
        '@type': 'ImageObject',
        name: item.title,
        description: item.description || undefined,
        contentUrl: item.image_url,
        representativeOfPage: canonicalUrl(locale, '/gallery'),
      })),
    },
  ]);

  return (
    <>
      <JsonLd data={schema} />
      <div className="container mx-auto px-4 pt-6">
        <Breadcrumbs locale={locale} items={crumbs} homeLabel={tNav('home')} />
      </div>
      <GalleryClientPage initialItems={items} />
      <RelatedLinks
        locale={locale}
        heading={locale === 'fr' ? 'Services et ressources associés' : 'Related services and resources'}
        links={[
          { title: tServices('title'), path: '/services' },
          { title: tNav('properties'), description: tNav('propertiesDescription'), path: '/properties' },
          { title: tNav('blog'), description: tNav('blogDescription'), path: '/blog' },
          { title: tNav('contact'), description: tNav('contactDescription'), path: '/contact' },
        ]}
        className="py-20 bg-white dark:bg-gray-900"
      />
    </>
  );
}
