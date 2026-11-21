import type { FaqFact } from './structured-data';

/**
 * Canonical FAQ copy. The same array feeds the visible FAQ block and the
 * FAQPage JSON-LD, so Google never sees an answer in structured data that is
 * missing from the page.
 */
export const homeFaqs: Record<'en' | 'fr', FaqFact[]> = {
  en: [
    {
      question: 'What services does Paraysco Consulting Inc. offer?',
      answer:
        'Paraysco Consulting Inc. offers six integrated practices: real estate and property management, engineering and infrastructure, construction project management, procurement and supply chain, investment advisory, and business consultancy. Each engagement is delivered by a multidisciplinary team from one firm.',
    },
    {
      question: 'How can I get started with Paraysco Consulting?',
      answer:
        'Contact Paraysco Consulting through the website contact form, by email at info@parayscoconsulting.com, or by phone on +237 676 914 581. The team schedules an initial consultation, scopes the requirement, and returns a written proposal with approach, timeline, and fees.',
    },
    {
      question: 'Do you work with international clients?',
      answer:
        'Yes. Paraysco Consulting serves international development organisations, foreign investors, and multinational corporations, and works alongside global consulting partners. Projects are delivered across Cameroon, Nigeria, Ghana, Equatorial Guinea, and the wider African market.',
    },
    {
      question: 'What makes Paraysco Consulting different from other consulting firms?',
      answer:
        'Paraysco Consulting delivers real estate, engineering, construction, procurement, investment, and business advisory under one roof instead of passing clients between separate firms. The firm combines local knowledge of African markets with international delivery standards and a focus on sustainable, long-term outcomes.',
    },
    {
      question: 'How does Paraysco Consulting ensure project success?',
      answer:
        'Every engagement follows a documented project management method with defined milestones, cost and schedule controls, regular progress reporting, and quality assurance checkpoints. Clients receive transparent reporting from kickoff to handover.',
    },
  ],
  fr: [
    {
      question: 'Quels services Paraysco Consulting Inc. propose-t-il ?',
      answer:
        "Paraysco Consulting Inc. propose six expertises intégrées : immobilier et gestion de propriétés, ingénierie et infrastructure, gestion de projets de construction, approvisionnement et chaîne d'approvisionnement, conseil en investissement et conseil aux entreprises. Chaque mission est assurée par une équipe pluridisciplinaire au sein d'un même cabinet.",
    },
    {
      question: 'Comment démarrer un projet avec Paraysco Consulting ?',
      answer:
        "Contactez Paraysco Consulting via le formulaire du site, par e-mail à info@parayscoconsulting.com ou par téléphone au +237 676 914 581. L'équipe planifie une consultation initiale, cadre le besoin et remet une proposition écrite précisant l'approche, le calendrier et les honoraires.",
    },
    {
      question: 'Travaillez-vous avec des clients internationaux ?',
      answer:
        "Oui. Paraysco Consulting accompagne des organisations internationales de développement, des investisseurs étrangers et des multinationales, en collaboration avec des partenaires de conseil internationaux. Les projets sont livrés au Cameroun, au Nigeria, au Ghana, en Guinée équatoriale et sur le marché africain.",
    },
    {
      question: "Qu'est-ce qui distingue Paraysco Consulting des autres cabinets ?",
      answer:
        "Paraysco Consulting réunit l'immobilier, l'ingénierie, la construction, les achats, l'investissement et le conseil aux entreprises au sein d'un seul cabinet, au lieu de renvoyer le client vers des prestataires séparés. Le cabinet associe une connaissance locale des marchés africains à des standards de livraison internationaux.",
    },
    {
      question: 'Comment Paraysco Consulting assure-t-il la réussite des projets ?',
      answer:
        "Chaque mission suit une méthode documentée de gestion de projet avec des jalons définis, un suivi des coûts et des délais, des rapports d'avancement réguliers et des points de contrôle qualité. Le client dispose d'un reporting transparent du lancement à la livraison.",
    },
  ],
};

export const serviceFaqs: Record<'en' | 'fr', FaqFact[]> = {
  en: [
    {
      question: 'What does Paraysco Consulting do?',
      answer:
        'Paraysco Consulting is a multidisciplinary professional services firm based in Limbe, Cameroon. It advises on real estate and property management, engineering and infrastructure, construction project management, procurement and supply chain, investment advisory, and business strategy for clients across Africa.',
    },
    {
      question: 'Which countries does Paraysco Consulting serve?',
      answer:
        'Paraysco Consulting is headquartered in Limbe, Cameroon, and serves clients in Cameroon, Nigeria, Ghana, Equatorial Guinea, and the wider African market. International clients are supported remotely and on site.',
    },
    {
      question: 'How much does a consulting engagement cost?',
      answer:
        'Fees are scoped per engagement because mandates range from a single feasibility study to multi-year project management. Paraysco Consulting issues a written proposal with a fixed scope, deliverables, timeline, and fee structure after the initial consultation.',
    },
    {
      question: 'How do I start a project with Paraysco Consulting?',
      answer:
        'Send a brief through the contact page, email info@parayscoconsulting.com, or call +237 676 914 581. You will receive an initial consultation, a scoping discussion, and a written proposal before any work begins.',
    },
    {
      question: 'Does Paraysco Consulting work in English and French?',
      answer:
        'Yes. Paraysco Consulting delivers engagements in both English and French, which covers the official languages of Cameroon and most client markets in Central and West Africa.',
    },
    {
      question: 'Can Paraysco Consulting manage a project end to end?',
      answer:
        'Yes. The firm can take a project from feasibility and design review through procurement, construction supervision, cost control, and handover, using one accountable team instead of separate consultants for each stage.',
    },
  ],
  fr: [
    {
      question: 'Que fait Paraysco Consulting ?',
      answer:
        "Paraysco Consulting est un cabinet pluridisciplinaire de services professionnels basé à Limbé, au Cameroun. Il conseille en immobilier et gestion de propriétés, ingénierie et infrastructure, gestion de projets de construction, approvisionnement et chaîne d'approvisionnement, investissement et stratégie d'entreprise pour des clients à travers l'Afrique.",
    },
    {
      question: 'Dans quels pays Paraysco Consulting intervient-il ?',
      answer:
        "Paraysco Consulting est basé à Limbé, au Cameroun, et accompagne des clients au Cameroun, au Nigeria, au Ghana, en Guinée équatoriale et sur le marché africain. Les clients internationaux sont accompagnés à distance et sur site.",
    },
    {
      question: "Combien coûte une mission de conseil ?",
      answer:
        "Les honoraires sont définis mission par mission, car un mandat peut aller d'une étude de faisabilité à une gestion de projet pluriannuelle. Paraysco Consulting remet une proposition écrite précisant le périmètre, les livrables, le calendrier et les honoraires après la consultation initiale.",
    },
    {
      question: 'Comment démarrer un projet avec Paraysco Consulting ?',
      answer:
        "Envoyez un brief via la page contact, par e-mail à info@parayscoconsulting.com ou par téléphone au +237 676 914 581. Vous bénéficiez d'une consultation initiale, d'un cadrage du besoin et d'une proposition écrite avant le début des travaux.",
    },
    {
      question: 'Paraysco Consulting travaille-t-il en français et en anglais ?',
      answer:
        "Oui. Paraysco Consulting intervient en français et en anglais, ce qui couvre les langues officielles du Cameroun et de la plupart des marchés clients en Afrique centrale et de l'Ouest.",
    },
    {
      question: 'Paraysco Consulting peut-il gérer un projet de bout en bout ?',
      answer:
        "Oui. Le cabinet peut accompagner un projet depuis l'étude de faisabilité et la revue de conception jusqu'aux achats, à la supervision de chantier, au contrôle des coûts et à la réception, avec une seule équipe responsable.",
    },
  ],
};
