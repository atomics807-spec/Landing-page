import { setRequestLocale, getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import type { Locale } from '@/i18n';
import { buildMetadata } from '@/lib/seo';
import { createPublicClient as createClient } from '@/lib/supabase/public';
import { homeFaqs } from '@/lib/faqs';
import { faqNode, graph, webPageNode, type FaqFact } from '@/lib/structured-data';
import { JsonLd } from '@/components/seo';
import {
  HeroSection,
  StatisticsSection,
  AboutSection,
  ServicesSection,
  FounderSection,
  SubcompaniesSection,
  TestimonialsSection,
  CTASection,
  NewsletterSection,
  ExploreLinksSection,
} from '@/components/home';
import { FaqAccordion } from '@/components/seo/faq-accordion';
import { RevealObserver } from '@/components/ui/reveal-observer';

export const revalidate = 3600;

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: HomePageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta.home' });

  return buildMetadata({
    title: t('title'),
    description: t('description'),
    path: '/',
    locale,
  });
}

/** Server-render the FAQ so the answers exist in the HTML that LLMs receive. */
async function getFaqs(locale: string): Promise<FaqFact[]> {
  const fallback = homeFaqs[locale === 'fr' ? 'fr' : 'en'];

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from('faqs')
      .select('question, question_en, question_fr, answer, answer_en, answer_fr')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    const localized = (data ?? [])
      .map((row) => ({
        question:
          locale === 'fr'
            ? row.question_fr || row.question
            : row.question_en || row.question,
        answer:
          locale === 'fr'
            ? row.answer_fr || row.answer
            : row.answer_en || row.answer,
      }))
      .filter((faq) => faq.question && faq.answer);

    return localized.length > 0 ? localized : fallback;
  } catch {
    return fallback;
  }
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: 'meta.home' });
  const faqT = await getTranslations({ locale, namespace: 'faqs' });
  const faqs = await getFaqs(locale);
  const schema = graph([
    webPageNode({
      locale,
      path: '/',
      title: t('title'),
      description: t('description'),
    }),
    faqNode(locale, '/', faqs),
  ]);

  return (
    <>
      <JsonLd data={schema} />
      <RevealObserver />
      <HeroSection locale={locale as Locale} />
      <StatisticsSection />
      <AboutSection locale={locale as Locale} />
      <ServicesSection locale={locale as Locale} />
      <FounderSection locale={locale as Locale} />
      <SubcompaniesSection locale={locale as Locale} />
      <TestimonialsSection />
      <FaqAccordion
        faqs={faqs}
        title={faqT('title')}
        subtitle={faqT('subtitle')}
        className="py-20 bg-gray-50 dark:bg-gray-800/50"
      />
      <CTASection locale={locale as Locale} />
      <NewsletterSection />
      <ExploreLinksSection locale={locale as Locale} />
    </>
  );
}
