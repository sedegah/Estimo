import Link from "next/link";

type Template = {
  label: string;
  code: string;
  caption: string;
  featured?: boolean;
};

const homes: Template[] = [
  { label: "Single Room Self Contain", code: "HOME-1R", caption: "Self contain / compact living" },
  { label: "Chamber & Hall Self Contain", code: "HOME-1B", caption: "Chamber and hall apartment" },
  { label: "2-Bedroom Home", code: "HOME-2B", caption: "Quickest way to a full estimate" },
  { label: "3-Bedroom Home", code: "HOME-3B", caption: "Family home" },
  { label: "4-Bedroom / Villa", code: "HOME-4B", caption: "Larger premium home" },
];

const commercial: Template[] = [
  { label: "Container / Kiosk", code: "SHOP-KIOSK", caption: "Small shop or roadside kiosk" },
  { label: "Shop / Retail", code: "SHOP-RETAIL", caption: "Retail or mini-mart" },
  { label: "Office", code: "COMM-OFF-S", caption: "Small office space" },
  { label: "Workshop / Small Factory", code: "IND-WORK", caption: "Light industrial space" },
];

function TemplateRow({ label, code, caption, featured }: Template) {
  return (
    <li className="mega-row">
      <div className="mega-row-copy">
        <span className="mega-row-title">
          {label}
        </span>
        <span className="mega-row-caption">{caption}</span>
      </div>
      <Link className="mega-row-cta" href={`/quick-estimate?template=${encodeURIComponent(code)}&fresh=1`}>
        Start estimate
      </Link>
    </li>
  );
}

export default function Home() {
  return (
    <main className="home-page">
      <section className="home-hero">
        <div className="home-hero-inner">
          <div className="home-copy">
            <p className="home-eyebrow">Electrical estimates, made visible</p>
            <h1>
              Know the Cost.
              <br />{" "}
              Before You Build.
            </h1>
            <p className="home-lead">
              Instant electrical estimating in Ghana<br className="home-lead-break" />{ " " }for homes, shops, offices and more.
            </p>
            <div className="home-actions">
              <Link className="home-cta" href="/new-estimate">
                <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                  <rect x="4" y="2" width="16" height="20" rx="2" />
                  <path d="M7 6h10M7.5 11h2m-1-1v2m6-1h2M7.5 17h2m-1-1v2m6-1h2" />
                </svg>
                Start an Estimate
              </Link>
              <Link className="home-cta-outline" href="/catalogue">
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                  <path d="m12 2 5 3-5 3-5-3 5-3m-5 3v6l5 3 5-3V5m-5 3v6M7 11l-5 3 5 3 5-3m-10 0v6l5 3 5-3v-6m-5 3v6m10-12 5 3-5 3-5-3m10 0v6l-5 3-5-3m5-3v6" />
                </svg>
                Check Material Prices
              </Link>
            </div>
          </div>

          {/* Use the approved reference directly. The crop shows only the house
              and diagonal accent, never the mockup's baked-in text or navigation. */}
          <div className="home-visual" role="img" aria-label="Contemporary Ghanaian home with warm architectural lighting">
            <div className="home-visual-crop" />
          </div>
        </div>
      </section>

      <div className="container">
        <section className="mega-lists" aria-label="Project types">
          <div className="mega-column">
            <h2 className="mega-heading">Homes</h2>
            <ul className="mega-list">
              {homes.map((template) => (
                <TemplateRow key={template.code} {...template} />
              ))}
            </ul>
          </div>
          <div className="mega-column">
            <h2 className="mega-heading">Business and commercial</h2>
            <ul className="mega-list">
              {commercial.map((template) => (
                <TemplateRow key={template.code} {...template} />
              ))}
            </ul>
          </div>
        </section>

        <section className="home-bottom">
          <Link className="home-bottom-cta" href="/catalogue">Check material prices</Link>
          <p className="home-bottom-note">
            Need supplier details, SKUs or pricing confidence? Those live in Professional tools, so this screen stays
            simple.
          </p>
        </section>
      </div>
    </main>
  );
}
