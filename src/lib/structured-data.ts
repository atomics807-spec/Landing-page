import { SITE_LEGAL_NAME, SITE_NAME, canonicalUrl, getSiteUrl, localePath } from './seo';

/** Stable entity identifiers. Every node references these instead of repeating data. */
export const ORGANIZATION_ID = () => `${getSiteUrl()}/#organization`;
export const WEBSITE_ID = () => `${getSiteUrl()}/#website`;
export const PLACE_ID = () => `${getSiteUrl()}/#place`;

const SOCIAL_PROFILES = [
  'https://www.facebook.com/share/1B3A4oumdE/',
  'https://www.instagram.com/parayscoconsultinginc',
  'https://www.tiktok.com/@parayscoconsultin',
  'https://www.linkedin.com/in/mola-scott-607760250',
];

const POSTAL_ADDRESS = {
  '@type': 'PostalAddress',
  streetAddress: 'Bota Middle Farms',
  addressLocality: 'Limbe',
  addressRegion: 'South West Region',
  postalCode: 'SWR',
  addressCountry: 'CM',
};

export interface ServiceFact {
  key: string;
  title: string;
  description: string;
  features: string[];
}

export interface FaqFact {
  question: string;
  answer: string;
}

export interface Crumb {
  name: string;
  path: string;
}

export function organizationNode(locale: string) {
  return {
    '@type': ['Organization', 'ProfessionalService'],
    '@id': ORGANIZATION_ID(),
    name: SITE_LEGAL_NAME,
    legalName: SITE_LEGAL_NAME,
    alternateName: ['Paraysco', 'PCI', 'Paraysco Consulting'],
    url: getSiteUrl(),
    logo: {
      '@type': 'ImageObject',
      '@id': `${getSiteUrl()}/#logo`,
      url: `${getSiteUrl()}/logo.png`,
      contentUrl: `${getSiteUrl()}/logo.png`,
      caption: SITE_LEGAL_NAME,
    },
    image: `${getSiteUrl()}/og-image.jpg`,
    description:
      'Multidisciplinary professional consulting firm providing integrated real estate, engineering, construction, procurement, investment advisory and business consultancy services across Africa.',
    slogan: 'Professional Solutions, Sustainable Growth',
    foundingDate: '2012',
    foundingLocation: { '@type': 'Place', name: 'Limbe, Cameroon' },
    telephone: '+237 676 914 581',
    email: 'info@parayscoconsulting.com',
    address: POSTAL_ADDRESS,
    geo: { '@type': 'GeoCoordinates', latitude: 4.0167, longitude: 9.2 },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        opens: '08:00',
        closes: '17:00',
      },
    ],
    priceRange: '$$',
    currenciesAccepted: 'USD, EUR, XAF, NGN',
    paymentAccepted: 'Bank transfer, card',
    areaServed: [
      { '@type': 'Country', name: 'Cameroon' },
      { '@type': 'Country', name: 'Nigeria' },
      { '@type': 'Country', name: 'Ghana' },
      { '@type': 'Country', name: 'Equatorial Guinea' },
      { '@type': 'Place', name: 'Africa' },
    ],
    knowsLanguage: ['en', 'fr'],
    sameAs: SOCIAL_PROFILES,
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: '+237 676 914 581',
        email: 'info@parayscoconsulting.com',
        contactType: 'sales',
        availableLanguage: ['en', 'fr'],
        areaServed: 'CM',
      },
      {
        '@type': 'ContactPoint',
        email: 'support@parayscoconsulting.com',
        contactType: 'customer support',
        availableLanguage: ['en', 'fr'],
      },
    ],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Consulting Services',
      url: canonicalUrl(locale, '/services'),
      itemListElement: [
        'Real Estate & Property Management',
        'Engineering & Infrastructure',
        'Construction Project Management',
        'Procurement & Supply Chain',
        'Investment Advisory',
        'Business Consultancy',
      ].map((name, index) => ({
        '@type': 'Offer',
        position: index + 1,
        itemOffered: {
          '@type': 'Service',
          name,
          provider: { '@id': ORGANIZATION_ID() },
        },
      })),
    },
  };
}

export function webSiteNode(locale: string) {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID(),
    url: getSiteUrl(),
    name: SITE_NAME,
    alternateName: SITE_LEGAL_NAME,
    description:
      'Professional consulting services in real estate, engineering, construction, procurement, investment advisory and business consultancy across Africa.',
    publisher: { '@id': ORGANIZATION_ID() },
    inLanguage: ['en', 'fr'],
    copyrightHolder: { '@id': ORGANIZATION_ID() },
  };
}

export function webPageNode({
  locale,
  path,
  title,
  description,
  type = 'WebPage',
}: {
  locale: string;
  path: string;
  title: string;
  description: string;
  type?: 'WebPage' | 'AboutPage' | 'ContactPage' | 'CollectionPage' | 'ItemPage';
}) {
  const url = canonicalUrl(locale, path);
  return {
    '@type': type,
    '@id': `${url}#webpage`,
    url,
    name: title,
    description,
    isPartOf: { '@id': WEBSITE_ID() },
    about: { '@id': ORGANIZATION_ID() },
    inLanguage: locale,
    primaryImageOfPage: `${getSiteUrl()}/og-image.jpg`,
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['h1', '[data-speakable]'],
    },
  };
}

export function servicesNode(locale: string, services: ServiceFact[]) {
  return {
    '@type': 'ItemList',
    '@id': `${canonicalUrl(locale, '/services')}#services`,
    name: 'Paraysco Consulting Services',
    numberOfItems: services.length,
    itemListElement: services.map((service, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Service',
        '@id': `${canonicalUrl(locale, '/services')}#service-${service.key}`,
        name: service.title,
        description: service.description,
        serviceType: service.title,
        provider: { '@id': ORGANIZATION_ID() },
        areaServed: [
          { '@type': 'Country', name: 'Cameroon' },
          { '@type': 'Place', name: 'Africa' },
        ],
        availableLanguage: ['en', 'fr'],
        url: `${canonicalUrl(locale, '/services')}#service-${service.key}`,
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: service.title,
          itemListElement: service.features.map((feature) => ({
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: feature },
          })),
        },
      },
    })),
  };
}

export function faqNode(locale: string, path: string, faqs: FaqFact[]) {
  const url = canonicalUrl(locale, path);
  return {
    '@type': 'FAQPage',
    '@id': `${url}#faq`,
    url,
    inLanguage: locale,
    isPartOf: { '@id': `${url}#webpage` },
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function breadcrumbNode(locale: string, crumbs: Crumb[]) {
  return {
    '@type': 'BreadcrumbList',
    '@id': `${canonicalUrl(locale, crumbs[crumbs.length - 1]?.path || '/')}#breadcrumb`,
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: canonicalUrl(locale, crumb.path),
    })),
  };
}

export function blogPostingNode({
  locale,
  path,
  post,
}: {
  locale: string;
  path: string;
  post: {
    title: string;
    excerpt?: string | null;
    content?: string | null;
    cover_image?: string | null;
    image_url?: string | null;
    author_name?: string | null;
    published_at?: string | null;
    created_at?: string | null;
    updated_at?: string | null;
  };
}) {
  const url = canonicalUrl(locale, path);
  const image = post.cover_image || post.image_url || `${getSiteUrl()}/og-image.jpg`;
  return {
    '@type': 'BlogPosting',
    '@id': `${url}#article`,
    headline: post.title,
    description: post.excerpt || post.content?.slice(0, 300) || post.title,
    image,
    datePublished: post.published_at || post.created_at || undefined,
    dateModified: post.updated_at || post.published_at || post.created_at || undefined,
    inLanguage: locale,
    isPartOf: { '@id': `${url}#webpage` },
    mainEntityOfPage: { '@id': `${url}#webpage` },
    author: {
      '@type': 'Person',
      name: post.author_name || 'Paraysco Team',
      worksFor: { '@id': ORGANIZATION_ID() },
    },
    publisher: { '@id': ORGANIZATION_ID() },
  };
}

export function realEstateListingNode({
  locale,
  path,
  property,
}: {
  locale: string;
  path: string;
  property: {
    title: string;
    description?: string | null;
    images?: string[] | null;
    price?: number | string | null;
    currency?: string | null;
    status?: string | null;
    property_type?: string | null;
    location?: string | null;
    address?: string | null;
    bedrooms?: number | null;
    bathrooms?: number | null;
    area_sqm?: number | null;
  };
}) {
  const url = canonicalUrl(locale, path);
  const isResidential = property.property_type === 'residential';
  return {
    '@type': isResidential ? ['RealEstateListing', 'SingleFamilyResidence'] : 'RealEstateListing',
    '@id': `${url}#listing`,
    name: property.title,
    description: property.description?.slice(0, 500) || property.title,
    image: property.images?.length ? property.images : `${getSiteUrl()}/og-image.jpg`,
    url,
    isPartOf: { '@id': `${url}#webpage` },
    address: {
      '@type': 'PostalAddress',
      streetAddress: property.address || undefined,
      addressLocality: property.location || undefined,
      addressCountry: 'CM',
    },
    ...(property.bedrooms ? { numberOfRooms: property.bedrooms } : {}),
    ...(property.bathrooms ? { numberOfBathroomsTotal: property.bathrooms } : {}),
    ...(property.area_sqm
      ? {
          floorSize: {
            '@type': 'QuantitativeValue',
            value: property.area_sqm,
            unitCode: 'MTK',
          },
        }
      : {}),
    offers: {
      '@type': 'Offer',
      price: property.price != null ? Number(property.price) : undefined,
      priceCurrency: property.currency || 'USD',
      availability: property.status === 'sold' ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
      url,
      seller: { '@id': ORGANIZATION_ID() },
    },
  };
}

/** Wrap nodes in a single `@graph` so crawlers see one connected entity graph. */
export function graph(nodes: unknown[]) {
  return {
    '@context': 'https://schema.org',
    '@graph': nodes.filter(Boolean),
  };
}

/** Serialize JSON-LD safely for inline `<script>` injection. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/** Visible path for a page, useful for breadcrumb items. */
export function pagePath(locale: string, path: string) {
  return localePath(locale, path);
}
