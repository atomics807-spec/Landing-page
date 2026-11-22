import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { createPublicClient as createClient } from '@/lib/supabase/public';
import { buildMetadata } from '@/lib/seo';
import { breadcrumbNode, graph, webPageNode } from '@/lib/structured-data';
import { Breadcrumbs, JsonLd } from '@/components/seo';
import TeamClientPage from './client-page';

export const revalidate = 3600;

interface TeamPageProps {
  params: Promise<{ locale: string }>;
}

interface TeamMemberRow {
  id: string;
  name: string;
  position: string;
  bio: string;
  image_url: string;
  linkedin_url: string;
  twitter_url: string;
  is_active: boolean;
}

async function getTeamMembers(): Promise<TeamMemberRow[]> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from('team_members')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .limit(24);
    return (data ?? []) as TeamMemberRow[];
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: TeamPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta.team' });

  return buildMetadata({
    title: t('title'),
    description: t('description'),
    path: '/team',
    locale,
  });
}

export default async function TeamPage({ params }: TeamPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const members = await getTeamMembers();
  const t = await getTranslations({ locale, namespace: 'meta.team' });
  const tNav = await getTranslations({ locale, namespace: 'navigation' });
  const crumbs = [{ name: tNav('team'), path: '/team' }];

  const schema = graph([
    webPageNode({
      locale,
      path: '/team',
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
      <TeamClientPage initialMembers={members} />
    </>
  );
}
