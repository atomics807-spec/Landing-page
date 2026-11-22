import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { createPublicClient as createClient } from '@/lib/supabase/public';
import { buildMetadata, canonicalUrl } from '@/lib/seo';
import { breadcrumbNode, graph, ORGANIZATION_ID, webPageNode } from '@/lib/structured-data';
import { Breadcrumbs, JsonLd, RelatedLinks } from '@/components/seo';
import ProductsClientPage from './client-page';

export const revalidate = 3600;

interface ProductsPageProps {
  params: Promise<{ locale: string }>;
}

interface ProductRow {
  id: string;
  name: string;
  description: string | null;
  price: number;
  currency: string | null;
  category: string | null;
  stock: number | null;
  image_url: string | null;
  images: string[] | null;
}

async function getProducts(): Promise<ProductRow[]> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from('products')
      .select('id, name, description, price, currency, category, stock, image_url, images')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(24);
    return (data ?? []) as ProductRow[];
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: ProductsPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta.products' });

  return buildMetadata({
    title: t('title'),
    description: t('description'),
    path: '/products',
    locale,
  });
}

export default async function ProductsPage({ params }: ProductsPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const products = await getProducts();
  const t = await getTranslations({ locale, namespace: 'meta.products' });
  const tNav = await getTranslations({ locale, namespace: 'navigation' });
  const tServices = await getTranslations({ locale, namespace: 'services' });
  const crumbs = [{ name: tNav('products'), path: '/products' }];

  const schema = graph([
    webPageNode({
      locale,
      path: '/products',
      title: t('title'),
      description: t('description'),
      type: 'CollectionPage',
    }),
    breadcrumbNode(locale, crumbs),
    products.length
      ? {
          '@type': 'ItemList',
          name: t('title'),
          numberOfItems: products.length,
          itemListElement: products.map((product, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            item: {
              '@type': 'Product',
              name: product.name,
              description: product.description || undefined,
              category: product.category || undefined,
              image: product.images?.[0] || product.image_url || undefined,
              offers: {
                '@type': 'Offer',
                price: Number(product.price),
                priceCurrency: product.currency || 'USD',
                availability:
                  (product.stock ?? 0) > 0
                    ? 'https://schema.org/InStock'
                    : 'https://schema.org/OutOfStock',
                url: canonicalUrl(locale, '/products'),
                seller: { '@id': ORGANIZATION_ID() },
              },
            },
          })),
        }
      : null,
  ]);

  return (
    <>
      <JsonLd data={schema} />
      <div className="container mx-auto px-4 pt-6">
        <Breadcrumbs locale={locale} items={crumbs} homeLabel={tNav('home')} />
      </div>
      <ProductsClientPage />
      <RelatedLinks
        locale={locale}
        heading={locale === 'fr' ? 'Services et ressources associés' : 'Related services and resources'}
        links={[
          { title: tServices('title'), path: '/services' },
          { title: tNav('properties'), description: tNav('propertiesDescription'), path: '/properties' },
          { title: tNav('sourcing'), description: tNav('sourcingDescription'), path: '/sourcing' },
          { title: tNav('contact'), description: tNav('contactDescription'), path: '/contact' },
        ]}
        className="py-20 bg-white dark:bg-gray-900"
      />
    </>
  );
}
