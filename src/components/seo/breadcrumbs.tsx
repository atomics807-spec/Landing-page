import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import type { Crumb } from '@/lib/structured-data';
import { localePath } from '@/lib/seo';

interface BreadcrumbsProps {
  locale: string;
  items: Crumb[];
  homeLabel?: string;
  className?: string;
}

/**
 * Visible, server-rendered breadcrumb trail with BreadcrumbList microdata.
 * Gives crawlers a short path from the homepage to every deep page and exposes
 * the hierarchy to answer engines at the same time.
 */
export function Breadcrumbs({ locale, items, homeLabel = 'Home', className }: BreadcrumbsProps) {
  const trail: Crumb[] = [{ name: homeLabel, path: '/' }, ...items];

  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol
        itemScope
        itemType="https://schema.org/BreadcrumbList"
        className="flex flex-wrap items-center gap-1 text-sm text-gray-600 dark:text-gray-300"
      >
        {trail.map((crumb, index) => {
          const isLast = index === trail.length - 1;
          return (
            <li
              key={`${crumb.path}-${index}`}
              itemProp="itemListElement"
              itemScope
              itemType="https://schema.org/ListItem"
              className="flex items-center gap-1"
            >
              {isLast ? (
                <span itemProp="name" aria-current="page" className="font-medium text-gray-700 dark:text-gray-200">
                  {crumb.name}
                </span>
              ) : (
                <Link
                  href={localePath(locale, crumb.path)}
                  itemProp="item"
                  className="hover:text-primary-600 dark:hover:text-primary-400"
                >
                  <span itemProp="name">{crumb.name}</span>
                </Link>
              )}
              <meta itemProp="position" content={String(index + 1)} />
              {!isLast && <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
