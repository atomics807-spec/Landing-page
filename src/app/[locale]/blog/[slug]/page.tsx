import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { createPublicClient as createClient } from '@/lib/supabase/public';
import { buildMetadata } from '@/lib/seo';
import {
  blogPostingNode,
  breadcrumbNode,
  graph,
  webPageNode,
} from '@/lib/structured-data';
import { Breadcrumbs, JsonLd, RelatedLinks } from '@/components/seo';
import BlogPostClientPage from './client-page';

export const revalidate = 3600;

// Blog bodies are authored in English only. French detail URLs therefore
// canonicalise to the English article instead of competing as duplicates.
const CONTENT_LOCALE = 'en';

interface BlogPostPageProps {
  params: Promise<{ locale: string; slug: string }>;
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
  author_name: string | null;
  published_at: string | null;
  created_at: string | null;
  updated_at: string | null;
  is_published: boolean;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Resolve an article by its canonical slug, falling back to the legacy UUID
 * route so old links keep working. The page then 308s the UUID URL to the slug.
 */
async function getPost(segment: string): Promise<BlogPostRow | null> {
  const supabase = await createClient();

  const bySlug = await supabase
    .from('newsletters')
    .select('*')
    .eq('slug', segment)
    .eq('is_published', true)
    .maybeSingle();

  if (bySlug.data) return bySlug.data as BlogPostRow;

  if (!UUID_RE.test(segment)) return null;

  const byId = await supabase
    .from('newsletters')
    .select('*')
    .eq('id', segment)
    .eq('is_published', true)
    .maybeSingle();

  return (byId.data as BlogPostRow) ?? null;
}

async function getRelatedPosts(postId: string, limit = 3) {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from('newsletters')
      .select('id, slug, title, excerpt, published_at')
      .eq('is_published', true)
      .neq('id', postId)
      .order('published_at', { ascending: false })
      .limit(limit);
    return data ?? [];
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { locale, slug } = await params;

  const post = await getPost(slug);
  if (!post) return {};

  const title = post.title;
  const description = post.excerpt || post.content?.slice(0, 160) || '';
  const postImage = post.cover_image || post.image_url || '/og-image.jpg';
  const path = `/blog/${post.slug || post.id}`;

  return buildMetadata({
    title,
    description,
    path,
    locale,
    canonicalLocale: CONTENT_LOCALE,
    availableLocales: [CONTENT_LOCALE],
    image: postImage,
    type: 'article',
    publishedTime: post.published_at || post.created_at || undefined,
    modifiedTime: post.updated_at || post.published_at || undefined,
    authors: post.author_name ? [post.author_name] : undefined,
  });
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const post = await getPost(slug);
  if (!post) notFound();

  // Consolidate legacy UUID URLs onto the slug so only one URL is indexed.
  if (post.slug && post.slug !== slug) {
    permanentRedirect(`/${locale}/blog/${post.slug}`);
  }

  const path = `/blog/${post.slug || post.id}`;
  const tNav = await getTranslations({ locale, namespace: 'navigation' });
  const tServices = await getTranslations({ locale, namespace: 'services' });
  const related = await getRelatedPosts(post.id);

  const crumbs = [
    { name: tNav('blog'), path: '/blog' },
    { name: post.title, path },
  ];

  const schema = graph([
    webPageNode({
      locale: CONTENT_LOCALE,
      path,
      title: post.title,
      description: post.excerpt || post.content?.slice(0, 160) || post.title,
      type: 'ItemPage',
    }),
    blogPostingNode({ locale: CONTENT_LOCALE, path, post }),
    breadcrumbNode(CONTENT_LOCALE, crumbs),
  ]);

  const relatedLinks = [
    ...related.map((item) => ({
      title: item.title,
      description: item.excerpt || undefined,
      path: `/blog/${item.slug || item.id}`,
    })),
    { title: tServices('title'), path: '/services' },
    { title: tNav('properties'), description: tNav('propertiesDescription'), path: '/properties' },
    { title: tNav('contact'), description: tNav('contactDescription'), path: '/contact' },
  ];

  return (
    <>
      <JsonLd data={schema} />
      <div className="container mx-auto px-4 pt-6">
        <Breadcrumbs locale={locale} items={crumbs} homeLabel={tNav('home')} />
      </div>
      <BlogPostClientPage initialPost={post} />
      <RelatedLinks
        locale={locale}
        heading={locale === 'fr' ? 'À lire ensuite' : 'Read next'}
        intro={
          locale === 'fr'
            ? 'Autres analyses et pages de services en lien avec cet article.'
            : 'More analysis and service pages related to this article.'
        }
        links={relatedLinks}
        className="py-20 bg-gray-50 dark:bg-gray-800/40"
      />
    </>
  );
}
