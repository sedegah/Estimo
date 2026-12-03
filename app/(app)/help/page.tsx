"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AppIcon, type AppIconName } from "@/components/ui/app-icon";

type Guide = {
  title: string;
  body: string;
  href: string;
  icon: AppIconName;
  tone: "blue" | "gold" | "green" | "violet" | "mint";
};

const GUIDES: Guide[] = [
  {
    title: "Getting Started",
    body: "Learn what ESTIMO does and how to set up.",
    href: "/help/getting-started",
    icon: "bolt",
    tone: "blue",
  },
  {
    title: "Creating an Estimate",
    body: "Follow the simple steps to get a complete estimate.",
    href: "/help/creating-an-estimate",
    icon: "list",
    tone: "gold",
  },
  {
    title: "Configuring Special Loads",
    body: "Add and set up items like ACs, heaters, pumps and more.",
    href: "/help/special-loads",
    icon: "shop",
    tone: "green",
  },
  {
    title: "Understanding Materials and Cost",
    body: "See how quantities, prices and the total are calculated.",
    href: "/help/materials-and-cost",
    icon: "coins",
    tone: "violet",
  },
  {
    title: "Contact Support",
    body: "Get help from the ESTIMO team.",
    href: "/help/contact-support",
    icon: "help",
    tone: "mint",
  },
];

const FAQ: { question: string; answer: string }[] = [
  {
    question: "How do I start a new estimate?",
    answer:
      "Open New Estimate from the sidebar, pick the building type that matches the job, then work through Project Details, Spaces & Points, Special Loads and Estimate & Materials. Every screen prices from the same itemized bill, so the total does not change as you move between them.",
  },
  {
    question: "Can I add appliances like a water heater or air conditioner?",
    answer:
      "Yes. On the Special Loads step choose the appliance and ESTIMO sizes its circuit, cable and protection. Air conditioners are already seeded per bedroom and living area for homes; you can remove or add them.",
  },
  {
    question: "How are material quantities and costs calculated?",
    answer:
      "Quantities come from the ESTIMO-GH-QTY rule set: room dimensions and point counts produce cable runs, containment, boxes, switches and boards. Those quantities are priced at the live catalogue, including pack rounding, so the bill reflects what you actually buy.",
  },
  {
    question: "Can I edit the rooms, points or dimensions?",
    answer:
      "Yes. Change a room's length, width or height and its points recalculate. You can also add or remove spaces, and adjust light and socket counts; overrides travel with the estimate into the itemized bill and PDF.",
  },
  {
    question: "Are the prices up to date and for Ghana?",
    answer:
      "Prices are GHS catalogue prices maintained for the Ghana market and refreshed from the ESTIMO price list. The header currency picker converts the display to USD, GBP or EUR at the daily rate; the estimate itself stays in cedis.",
  },
];

const WALKTHROUGH = [
  "Choose the building type — the template and its rooms load automatically.",
  "Adjust room sizes and point counts; the bill recalculates as you type.",
  "Add special loads such as ACs, water heaters, pumps or an EV charger.",
  "Review the estimate, open the itemized bill, then save or download the PDF.",
];

export default function HelpPage() {
  const [query, setQuery] = useState("");
  const [videoOpen, setVideoOpen] = useState(false);

  const term = query.trim().toLowerCase();
  const guides = useMemo(
    () =>
      GUIDES.filter(
        (guide) =>
          !term || `${guide.title} ${guide.body}`.toLowerCase().includes(term),
      ),
    [term],
  );
  const faqs = useMemo(
    () =>
      FAQ.filter(
        (entry) =>
          !term || `${entry.question} ${entry.answer}`.toLowerCase().includes(term),
      ),
    [term],
  );

  return (
    <div className="help-page">
      <header className="help-head">
        <h1>ESTIMO Help &amp; Guidance</h1>
        <p>Simple guides, quick answers and support to help you get the most from ESTIMO.</p>
        <span className="help-bar" aria-hidden="true" />
      </header>

      <form
        className="help-search"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          document.getElementById("help-guides")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
      >
        <AppIcon name="search" size={19} />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder='Search for help (e.g. "add a special load", "calculate material cost")'
          aria-label="Search help"
        />
        <button type="submit">Search</button>
      </form>

      <section className="help-section" id="help-guides">
        <h2>Quick Guides</h2>
        {guides.length ? (
          <div className="help-guides">
            {guides.map((guide) => (
              <Link className="help-guide" href={guide.href} key={guide.title}>
                <span className={`help-guide-icon is-${guide.tone}`}>
                  <AppIcon name={guide.icon} size={22} />
                </span>
                <b>{guide.title}</b>
                <p>{guide.body}</p>
                <span className="help-guide-arrow">
                  <AppIcon name="arrow" size={15} />
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="help-empty">No guides match “{query}”. Try a different word.</p>
        )}
      </section>

      <div className="help-lower">
        <section className="help-section">
          <h2>Frequently Asked Questions (FAQ)</h2>
          {faqs.length ? (
            <div className="help-faqs">
              {faqs.map((entry, index) => (
                <details className="help-faq" key={entry.question} open={index === 0 && !term}>
                  <summary>
                    {entry.question}
                    <AppIcon name="chevron" size={16} />
                  </summary>
                  <p>{entry.answer}</p>
                </details>
              ))}
            </div>
          ) : (
            <p className="help-empty">No answers match “{query}”. Try a different word or contact support.</p>
          )}
        </section>

        <aside className="help-aside">
          <section className="help-video">
            <button
              className="help-video-thumb"
              type="button"
              onClick={() => setVideoOpen(true)}
              aria-label="Open the ESTIMO walkthrough"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/estimo-plan-banner.png" alt="" />
              <span className="help-play">
                <AppIcon name="arrow" size={20} />
              </span>
              <span className="help-duration">2:08</span>
            </button>
            <div className="help-video-body">
              <h3>How ESTIMO Works</h3>
              <p>A quick overview from start to finish.</p>
              <button type="button" className="help-link" onClick={() => setVideoOpen(true)}>
                Watch walkthrough <AppIcon name="arrow" size={14} />
              </button>
            </div>
          </section>

          <section className="help-support">
            <span className="help-support-icon">
              <AppIcon name="help" size={22} />
            </span>
            <div>
              <h3>Need more help?</h3>
              <p>Talk to our support team or send us a message.</p>
            </div>
            <a className="help-support-btn" href="tel:+233264005400">
              Contact Support
            </a>
          </section>
        </aside>
      </div>

      {videoOpen ? (
        <div className="help-modal-backdrop" role="presentation" onClick={() => setVideoOpen(false)}>
          <div
            className="help-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-walkthrough-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button className="help-modal-close" type="button" onClick={() => setVideoOpen(false)} aria-label="Close">
              ×
            </button>
            <h2 id="help-walkthrough-title">How ESTIMO Works</h2>
            <p>A two-minute walkthrough of the estimate flow.</p>
            <ol>
              {WALKTHROUGH.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <div className="help-modal-actions">
              <Link className="help-support-btn" href="/new-estimate" onClick={() => setVideoOpen(false)}>
                Start an estimate
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
