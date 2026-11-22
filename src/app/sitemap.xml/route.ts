import { createClient } from '@supabase/supabase-js';
import { getSiteUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

const STATIC_SITEMAP_ID = 0;
const BLOG_ID_OFFSET = 1;
const PROPERTY_ID_OFFSET = 10_001;
const DYNAMIC_CHUNK_SIZE = 1000;

async function sitemapIds(): Promise<number[]> {
  const ids = [STATIC_SITEMAP_ID];
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) return ids;

  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false },
    });
    const [posts, properties] = await Promise.all([
      supabase
        .from('newsletters')
        .select('*', { count: 'exact', head: true })
        .eq('is_published', true),
      supabase
        .from('properties')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true),
    ]);

    const blogChunks = Math.ceil((posts.count ?? 0) / DYNAMIC_CHUNK_SIZE);
    const propertyChunks = Math.ceil((properties.count ?? 0) / DYNAMIC_CHUNK_SIZE);

    for (let i = 0; i < blogChunks; i += 1) ids.push(BLOG_ID_OFFSET + i);
    for (let i = 0; i < propertyChunks; i += 1) ids.push(PROPERTY_ID_OFFSET + i);

    if (posts.error || properties.error) {
      if (blogChunks === 0) ids.push(BLOG_ID_OFFSET);
      if (propertyChunks === 0) ids.push(PROPERTY_ID_OFFSET);
    }
  } catch {
    ids.push(BLOG_ID_OFFSET, PROPERTY_ID_OFFSET);
  }

  return ids;
}

export async function GET() {
  const baseUrl = getSiteUrl();
  const ids = await sitemapIds();
  const urls = ids
    .map((id) => `  <sitemap><loc>${baseUrl}/sitemap/${id}.xml</loc></sitemap>`)
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</sitemapindex>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
