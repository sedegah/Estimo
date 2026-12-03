import Link from "next/link";
import { notFound } from "next/navigation";
import { AppIcon } from "@/components/ui/app-icon";
import { HELP_GUIDES, guideBySlug } from "@/lib/help/guides";

export function generateStaticParams() {
  return HELP_GUIDES.map((guide) => ({ guide: guide.slug }));
}

export default async function HelpGuidePage({ params }: { params: Promise<{ guide: string }> }) {
  const { guide: slug } = await params;
  const guide = guideBySlug(slug);
  if (!guide) notFound();

  const related = guide.related
    .map((entry) => guideBySlug(entry))
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

  return (
    <div className="guide-page">
      <Link className="guide-back" href="/help">
        ← Back to Help &amp; Guidance
      </Link>

      <header className="guide-head">
        <p className="guide-eyebrow">Help · Quick guide</p>
        <h1>{guide.title}</h1>
        <p>{guide.intro}</p>
        <div className="guide-meta">
          <span className="guide-bar" aria-hidden="true" />
          <span>{guide.readTime}</span>
        </div>
      </header>

      <div className="guide-grid">
        <article className="guide-body">
          {guide.sections.map((section, index) => (
            <section className="guide-section" id={`section-${index + 1}`} key={section.heading}>
              <h2>{section.heading}</h2>
              {section.body ? <p>{section.body}</p> : null}
              {section.steps?.length ? (
                <ol className="guide-steps">
                  {section.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              ) : null}
              {section.bullets?.length ? (
                <ul className="guide-bullets">
                  {section.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}

          <div className="guide-cta">
            <div>
              <strong>Ready to put this into practice?</strong>
              <p>Start a fresh estimate; the template and its rooms load automatically.</p>
            </div>
            <Link className="guide-cta-btn" href="/new-estimate">
              Start an estimate <AppIcon name="arrow" size={15} />
            </Link>
          </div>
        </article>

        <aside className="guide-aside">
          <section className="guide-card">
            <h3>In this guide</h3>
            <ol>
              {guide.sections.map((section, index) => (
                <li key={section.heading}>
                  <a href={`#section-${index + 1}`}>{section.heading}</a>
                </li>
              ))}
            </ol>
          </section>

          {related.length ? (
            <section className="guide-card">
              <h3>Related guides</h3>
              <ul>
                {related.map((entry) => (
                  <li key={entry.slug}>
                    <Link href={`/help/${entry.slug}`}>{entry.title}</Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="guide-card guide-contact">
            <h3>Need more help?</h3>
            <p>Talk to the ESTIMO support team, Monday to Saturday.</p>
            <a className="guide-contact-btn" href="tel:+233264005400">
              +233 26 400 5400
            </a>
          </section>
        </aside>
      </div>
    </div>
  );
}
