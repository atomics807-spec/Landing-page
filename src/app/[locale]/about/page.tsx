import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { buildMetadata } from '@/lib/seo';
import {
  breadcrumbNode,
  graph,
  webPageNode,
} from '@/lib/structured-data';
import { Breadcrumbs, JsonLd, RelatedLinks } from '@/components/seo';
import AboutClientPage from './client-page';
import { CTASection } from '@/components/home/cta-section';
import type { Locale } from '@/i18n';

interface AboutPageProps {
  params: Promise<{ locale: string }>;
}

const howToSteps = {
  en: [
    ['Initial consultation', 'Submit an inquiry through the contact form or email info@parayscoconsulting.com and describe the project requirement.'],
    ['Discovery meeting', 'Meet the team to review objectives, constraints, budget and timeline.'],
    ['Written proposal', 'Receive a proposal with scope, deliverables, schedule and fees.'],
    ['Contract and kickoff', 'Approve the proposal and start work with a named project lead.'],
    ['Delivery and handover', 'Track progress through regular reports, quality checks and a formal handover.'],
  ],
  fr: [
    ['Consultation initiale', "Envoyez une demande via le formulaire de contact ou à info@parayscoconsulting.com en décrivant le besoin du projet."],
    ['Réunion de cadrage', "Rencontrez l'équipe pour examiner les objectifs, les contraintes, le budget et le calendrier."],
    ['Proposition écrite', 'Recevez une proposition précisant le périmètre, les livrables, le calendrier et les honoraires.'],
    ['Contrat et lancement', 'Validez la proposition et démarrez avec un chef de projet identifié.'],
    ['Livraison et réception', "Suivez l'avancement grâce à des rapports réguliers, des contrôles qualité et une réception formelle."],
  ],
} as const;

export async function generateMetadata({ params }: AboutPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta.about' });

  return buildMetadata({
    title: t('title'),
    description: t('description'),
    path: '/about',
    locale,
  });
}

export default async function AboutPage({ params }: AboutPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const tMeta = await getTranslations({ locale, namespace: 'meta.about' });
  const tNav = await getTranslations({ locale, namespace: 'navigation' });
  const tServices = await getTranslations({ locale, namespace: 'services' });

  const crumbs = [{ name: tNav('about'), path: '/about' }];
  const steps = howToSteps[locale === 'fr' ? 'fr' : 'en'];

  const schema = graph([
    webPageNode({
      locale,
      path: '/about',
      title: tMeta('title'),
      description: tMeta('description'),
      type: 'AboutPage',
    }),
    breadcrumbNode(locale, crumbs),
    {
      '@type': 'HowTo',
      name: locale === 'fr' ? 'Comment travailler avec Paraysco Consulting' : 'How to work with Paraysco Consulting',
      description:
        locale === 'fr'
          ? "Les étapes pour engager Paraysco Consulting sur un projet immobilier, d'ingénierie, de construction ou de conseil."
          : 'The steps to engage Paraysco Consulting for a real estate, engineering, construction or business consulting project.',
      inLanguage: locale,
      totalTime: 'P1D',
      step: steps.map(([name, text], index) => ({
        '@type': 'HowToStep',
        position: index + 1,
        name,
        text,
      })),
    },
  ]);

  return (
    <>
      <JsonLd data={schema} />
      <div className="container mx-auto px-4 pt-6">
        <Breadcrumbs locale={locale} items={crumbs} homeLabel={tNav('home')} />
      </div>
      <AboutClientPage />
      <RelatedLinks
        locale={locale}
        heading={locale === 'fr' ? 'Services et ressources associés' : 'Related services and resources'}
        intro={
          locale === 'fr'
            ? "Découvrez les expertises de Paraysco Consulting et les pages qui détaillent l'équipe, les filiales et la prise de contact."
            : 'Explore the practices that sit behind the firm, plus the pages for the team, subsidiary companies and contact.'
        }
        links={[
          { title: tServices('title'), path: '/services' },
          { title: tNav('team'), path: '/team' },
          { title: tNav('consultants'), path: '/consultants' },
          { title: tNav('subcompanies'), path: '/#subcompanies' },
          { title: tNav('contact'), description: tNav('contactDescription'), path: '/contact' },
        ]}
        className="py-20 bg-white dark:bg-gray-900"
      />
      <CTASection locale={locale as Locale} />
    </>
  );
}
