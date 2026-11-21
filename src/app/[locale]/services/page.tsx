import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { buildMetadata } from '@/lib/seo';
import { serviceFaqs } from '@/lib/faqs';
import { subsidiaries } from '@/lib/subsidiaries';
import {
  breadcrumbNode,
  faqNode,
  graph,
  servicesNode,
  webPageNode,
  type ServiceFact,
} from '@/lib/structured-data';
import { Breadcrumbs, FaqAccordion, JsonLd, RelatedLinks } from '@/components/seo';
import ServicesClientPage from './client-page';
import { CTASection } from '@/components/home/cta-section';
import type { Locale } from '@/i18n';

interface ServicesPageProps {
  params: Promise<{ locale: string }>;
}

const serviceKeys = [
  'realEstate',
  'engineering',
  'construction',
  'procurement',
  'investment',
  'consultancy',
] as const;

export async function generateMetadata({ params }: ServicesPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta.services' });

  return buildMetadata({
    title: t('title'),
    description: t('description'),
    path: '/services',
    locale,
  });
}

export default async function ServicesPage({ params }: ServicesPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: 'services' });
  const tMeta = await getTranslations({ locale, namespace: 'meta.services' });
  const tNav = await getTranslations({ locale, namespace: 'navigation' });
  const tSub = await getTranslations({ locale, namespace: 'subcompanies' });

  const services: ServiceFact[] = serviceKeys.map((key) => ({
    key,
    title: t(`${key}.title`),
    description: t(`${key}.description`),
    features: t.raw(`${key}.features`) as string[],
  }));

  const faqs = serviceFaqs[locale === 'fr' ? 'fr' : 'en'];
  const crumbs = [{ name: tNav('services'), path: '/services' }];

  const schema = graph([
    webPageNode({
      locale,
      path: '/services',
      title: tMeta('title'),
      description: tMeta('description'),
      type: 'CollectionPage',
    }),
    servicesNode(locale, services),
    faqNode(locale, '/services', faqs),
    breadcrumbNode(locale, crumbs),
  ]);

  const relatedLinks = [
    ...subsidiaries.map((company) => ({
      title: tSub(`${company.key}.name`),
      description: tSub(`${company.key}.description`),
      path: `/subsidiaries/${company.slug}`,
    })),
    {
      title: tNav('properties'),
      description: tNav('propertiesDescription'),
      path: '/properties',
    },
    {
      title: tNav('sourcing'),
      description: tNav('sourcingDescription'),
      path: '/sourcing',
    },
    {
      title: tNav('blog'),
      description: tNav('blogDescription'),
      path: '/blog',
    },
    {
      title: tNav('contact'),
      description: tNav('contactDescription'),
      path: '/contact',
    },
  ];

  return (
    <>
      <JsonLd data={schema} />
      <div className="container mx-auto px-4 pt-6">
        <Breadcrumbs locale={locale} items={crumbs} homeLabel={tNav('home')} />
      </div>
      <ServicesClientPage summary={t('summary')} />
      <FaqAccordion
        id="service-faq"
        faqs={faqs}
        title={t('faqTitle')}
        subtitle={t('faqSubtitle')}
        className="py-20 bg-gray-50 dark:bg-gray-800/50"
      />
      <RelatedLinks
        locale={locale}
        heading={t('relatedTitle')}
        intro={t('relatedIntro')}
        links={relatedLinks}
        className="py-20 bg-white dark:bg-gray-900"
      />
      <CTASection locale={locale as Locale} />
    </>
  );
}
