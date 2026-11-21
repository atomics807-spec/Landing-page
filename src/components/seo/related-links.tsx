import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { localePath } from '@/lib/seo';

export interface RelatedLink {
  title: string;
  description?: string;
  path: string;
}

interface RelatedLinksProps {
  locale: string;
  heading: string;
  intro?: string;
  links: RelatedLink[];
  className?: string;
}

/**
 * Server-rendered "related pages" block. Internal links are real anchors in the
 * HTML response, so crawlers can reach deep routes without executing JS.
 */
export function RelatedLinks({ locale, heading, intro, links, className }: RelatedLinksProps) {
  if (links.length === 0) return null;

  return (
    <section aria-labelledby="related-links-heading" className={className}>
      <div className="container mx-auto px-4">
        <h2 id="related-links-heading" className="text-2xl font-heading font-bold text-gray-900 dark:text-white mb-2">
          {heading}
        </h2>
        {intro && <p className="text-gray-600 dark:text-gray-300 mb-6 max-w-3xl">{intro}</p>}
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {links.map((link) => (
            <li key={link.path}>
              <Link
                href={localePath(locale, link.path)}
                className="group flex h-full flex-col rounded-xl border border-gray-200 bg-white p-5 transition-colors hover:border-primary-400 dark:border-gray-700 dark:bg-gray-900 dark:hover:border-primary-500"
              >
                <span className="flex items-center justify-between gap-3 font-semibold text-gray-900 dark:text-white">
                  {link.title}
                  <ArrowRight
                    aria-hidden="true"
                    className="h-4 w-4 flex-shrink-0 text-primary-600 transition-transform group-hover:translate-x-1 dark:text-primary-400"
                  />
                </span>
                {link.description && (
                  <span className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-400">
                    {link.description}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
