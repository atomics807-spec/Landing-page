import type { FaqFact } from '@/lib/structured-data';

interface FaqAccordionProps {
  faqs: FaqFact[];
  title: string;
  subtitle?: string;
  id?: string;
  className?: string;
}

/**
 * Answer-first FAQ block built on native `<details>` elements. The questions and
 * answers are present in the initial HTML (no hydration required), which is what
 * Google and LLM crawlers need to extract a direct answer.
 */
export function FaqAccordion({ faqs, title, subtitle, id = 'faq', className }: FaqAccordionProps) {
  if (faqs.length === 0) return null;

  return (
    <section id={id} aria-labelledby={`${id}-heading`} className={className}>
      <div className="container mx-auto px-4">
        <div className="max-w-3xl mx-auto text-center mb-10">
          <h2 id={`${id}-heading`} className="text-3xl md:text-4xl font-heading font-bold text-gray-900 dark:text-white mb-4">
            {title}
          </h2>
          {subtitle && <p className="text-lg text-gray-600 dark:text-gray-300">{subtitle}</p>}
        </div>

        <div className="max-w-3xl mx-auto bg-white dark:bg-gray-900 rounded-2xl shadow-lg p-6 md:p-10">
          {faqs.map((faq) => (
            <details
              key={faq.question}
              className="group border-b border-gray-200 py-5 last:border-b-0 dark:border-gray-700"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-lg font-medium text-gray-900 dark:text-white [&::-webkit-details-marker]:hidden">
                <h3 className="text-lg font-medium">{faq.question}</h3>
                <span aria-hidden="true" className="text-primary-600 transition-transform group-open:rotate-180">
                  +
                </span>
              </summary>
              <p className="mt-3 text-gray-600 dark:text-gray-300" data-speakable>
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
