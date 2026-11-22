import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { createPublicClient as createClient } from '@/lib/supabase/public';
import { buildMetadata } from '@/lib/seo';
import { breadcrumbNode, graph, webPageNode } from '@/lib/structured-data';
import { canonicalUrl } from '@/lib/seo';
import { Breadcrumbs, JsonLd } from '@/components/seo';
import BlogClientPage from './client-page';

export const revalidate = 3600;

interface BlogPageProps {
  params: Promise<{ locale: string }>;
}

interface BlogPostRow {
  id: string;
  slug: string | null;
  title: string;
  excerpt: string | null;
  content: string | null;
  cover_image: string | null;
  image_url: string | null;
  category: string | null;
  published_at: string | null;
  created_at: string | null;
  updated_at: string | null;
  author_name: string | null;
  is_published: boolean;
}

async function getPosts(): Promise<BlogPostRow[]> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from('newsletters')
      .select('*')
      .eq('is_published', true)
      .order('published_at', { ascending: false })
      .limit(24);
    return (data ?? []) as BlogPostRow[];
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: BlogPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta.blog' });

  return buildMetadata({
    title: t('title'),
    description: t('description'),
    path: '/blog',
    locale,
  });
}

export default async function BlogPage({ params }: BlogPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const posts = await getPosts();
  const tMeta = await getTranslations({ locale, namespace: 'meta.blog' });
  const tNav = await getTranslations({ locale, namespace: 'navigation' });
  const crumbs = [{ name: tNav('blog'), path: '/blog' }];

  const schema = graph([
    webPageNode({
      locale,
      path: '/blog',
      title: tMeta('title'),
      description: tMeta('description'),
      type: 'CollectionPage',
    }),
    breadcrumbNode(locale, crumbs),
    {
      '@type': 'Blog',
      '@id': `${canonicalUrl(locale, '/blog')}#blog`,
      url: canonicalUrl(locale, '/blog'),
      name: 'Paraysco Consulting Blog',
      description:
        'Insights on real estate, engineering, construction, procurement, investment, and business consultancy in Africa',
      inLanguage: locale,
      blogPost: posts.map((post) => ({
        '@type': 'BlogPosting',
        '@id': `${canonicalUrl(locale, `/blog/${post.slug || post.id}`)}#article`,
        url: canonicalUrl(locale, `/blog/${post.slug || post.id}`),
        headline: post.title,
        description: post.excerpt || undefined,
        image: post.cover_image || post.image_url || undefined,
        datePublished: post.published_at || post.created_at || undefined,
        dateModified: post.updated_at || post.published_at || undefined,
        author: {
          '@type': 'Person',
          name: post.author_name || 'Paraysco Consulting',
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
      <BlogClientPage initialPosts={posts} />
    </>
  );
}
