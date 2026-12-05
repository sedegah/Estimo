"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { DashboardHero } from "@/components/dashboard/dashboard-hero";
import { AppIcon, type AppIconName } from "@/components/ui/app-icon";
import { projectType, totalSpaces } from "@/lib/estimate-model";
import { estimateType, isEstimated, statusLabel } from "@/lib/estimates-view";
import { formatDate, formatDateTime, formatGhs, formatGhsOrNull } from "@/lib/format";
import type { PriceEntry } from "@/lib/quantity-engine/catalogue";
import { DRAFT_EVENT, readDraft, type EstimateDraft } from "@/lib/storage/draft";
import { SAVED_EVENT, listSavedEstimates } from "@/lib/storage/saved-estimates";
import type { SavedEstimate } from "@/lib/types";

type TemplateTile = { code: string; label: string; note: string; icon: AppIconName };

const TEMPLATES: TemplateTile[] = [
  { code: "HOME-1R", label: "Single Room Self Contain", note: "Self contain / studio", icon: "home" },
  { code: "HOME-1B", label: "Chamber & Hall Self Contain", note: "Chamber and hall", icon: "bed" },
  { code: "HOME-2B", label: "2-Bedroom", note: "Family Home", icon: "bed" },
  { code: "HOME-3B", label: "3-Bedroom", note: "Larger Home", icon: "home" },
  { code: "HOME-4B", label: "Villa", note: "Premium Home", icon: "villa" },
  { code: "SHOP-KIOSK", label: "Shop / Kiosk", note: "Retail Space", icon: "kiosk" },
  { code: "COMM-OFF-S", label: "Office", note: "Office Space", icon: "office" },
  { code: "IND-WORK", label: "Workshop", note: "Small Factory", icon: "factory" },
];

const MAX_ROWS = 5;

function activityMonths(projects: SavedEstimate[]): { label: string; count: number }[] {
  const now = new Date();
  return Array.from({ length: 6 }, (_, index) => {
    const month = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    const count = projects.filter((project) => {
      const saved = new Date(project.createdAt);
      return saved.getFullYear() === month.getFullYear() && saved.getMonth() === month.getMonth();
    }).length;
    return { label: month.toLocaleString("en-GH", { month: "short" }), count };
  });
}

export default function DashboardPage() {
  // subscribing to the currency repaints every price when the header picker changes
  const [projects, setProjects] = useState<SavedEstimate[]>([]);
  const [draft, setDraft] = useState<EstimateDraft | null>(null);
  const [prices, setPrices] = useState<Record<string, PriceEntry> | null>(null);
  const [liveTotals, setLiveTotals] = useState<Record<string, number>>({});
  const [draftTotal, setDraftTotal] = useState<number | null>(null);
  const [catalogueCount, setCatalogueCount] = useState<number | null>(null);
  const [months, setMonths] = useState<{ label: string; count: number }[]>([]);

  useEffect(() => {
    const syncProjects = () => setProjects(listSavedEstimates());
    const syncDraft = () => setDraft(readDraft());

    syncProjects();
    syncDraft();

    window.addEventListener(SAVED_EVENT, syncProjects);
    window.addEventListener(DRAFT_EVENT, syncDraft);
    window.addEventListener("storage", syncProjects);
    window.addEventListener("storage", syncDraft);

    return () => {
      window.removeEventListener(SAVED_EVENT, syncProjects);
      window.removeEventListener(DRAFT_EVENT, syncDraft);
      window.removeEventListener("storage", syncProjects);
      window.removeEventListener("storage", syncDraft);
    };
  }, []);

  // The pricing engine is a large chunk; it is fetched after the shell paints so the
  // dashboard can show saved totals immediately and upgrade them a moment later.
  useEffect(() => {
    let cancelled = false;
    void import("@/lib/estimate-live")
      .then((pricing) => pricing.fetchLivePrices())
      .then((next) => {
        if (!cancelled) setPrices(next);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    void import("@/lib/data/catalogue").then((data) => setCatalogueCount(data.CATALOGUE_MATERIALS.length));
  }, []);

  useEffect(() => {
    if (!prices) return;
    let cancelled = false;
    void import("@/lib/estimate-live").then((pricing) => {
      const next: Record<string, number> = {};
      for (const project of projects) {
        const total = pricing.priceSavedEstimate(project, prices);
        if (total !== null) next[project.id] = total;
      }
      if (!cancelled) setLiveTotals(next);
    });
    return () => {
      cancelled = true;
    };
  }, [projects, prices]);

  // drawn after mount so "last six months" is based on the browser's clock, not the server's
  useEffect(() => {
    setMonths(activityMonths(projects));
  }, [projects]);

  const totalFor = (project: SavedEstimate) => liveTotals[project.id] ?? project.totalGhs;

  const summary = useMemo(() => {
    const totals = projects
      .map((project) => liveTotals[project.id] ?? project.totalGhs)
      .filter((total): total is number => typeof total === "number" && Number.isFinite(total));
    const saved = projects.filter(isEstimated).length;
    const average = totals.length ? totals.reduce((sum, total) => sum + total, 0) / totals.length : null;
    const value = totals.length ? totals.reduce((sum, total) => sum + total, 0) : null;
    return { count: projects.length, saved, average, value, catalogue: catalogueCount };
  }, [projects, liveTotals, catalogueCount]);

  const recent = projects.slice(0, MAX_ROWS);
  // The resume card must show the same money the simple estimate opens at: build the
  // plan the way that screen does (counters -> spaces -> default loads/overrides) and price it.
  useEffect(() => {
    if (!draft || !prices) {
      setDraftTotal(null);
      return;
    }
    let cancelled = false;
    void import("@/lib/estimate-live").then((pricing) => {
      const templateId = pricing.TEMPLATE_FOR_CODE[draft.template];
      if (!templateId) return;
      try {
        const draftSpaces = pricing.spacesFromCounts(templateId, draft.counts);
        const defaults = pricing.defaultPlanAdditions({
          projectType: pricing.PROJECT_TYPE_FOR_CODE[draft.template],
          templateId,
          spaces: draftSpaces,
        });
        const total = pricing.liveEstimate({
          templateId,
          specLevel: pricing.specLevelForQuality(draft.quality),
          spaces: draftSpaces,
          prices,
          overrides: defaults.overrides,
          specialLoadInstances: defaults.instances,
        }).total;
        if (!cancelled) setDraftTotal(total);
      } catch {
        if (!cancelled) setDraftTotal(null);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [draft, prices]);
  const chartMax = Math.max(1, ...months.map((month) => month.count));

  const stats: { label: string; value: string; icon: AppIconName; gold?: boolean }[] = [
    { label: "Total Estimates", value: String(summary.count), icon: "coins", gold: true },
    { label: "Saved Projects", value: String(summary.saved), icon: "folder" },
    { label: "Catalogue Items", value: summary.catalogue == null ? "—" : summary.catalogue.toLocaleString("en-GH"), icon: "cart" },
    { label: "Avg. Project Cost", value: formatGhsOrNull(summary.average) ?? "—", icon: "trend" },
  ];

  return (
    <div className="dash">
      <DashboardHero totalValue={formatGhsOrNull(summary.value) ?? "—"} />

      <section className="dash-stats" aria-label="Workspace summary">
        {stats.map((stat) => (
          <article className="dash-card dash-stat" key={stat.label}>
            <span className={stat.gold ? "dash-stat-icon is-gold" : "dash-stat-icon"}>
              <AppIcon name={stat.icon} size={22} />
            </span>
            <div>
              <small>{stat.label}</small>
              <b>{stat.value}</b>
            </div>
          </article>
        ))}
      </section>

      {draft ? (
        <section className="dash-card dash-resume">
          <span className="dash-resume-icon">
            <AppIcon name="list" size={22} />
          </span>
          <div className="dash-resume-body">
            <span className="dash-eyebrow">Continue where you left off</span>
            <strong>{projectType(draft.template).label} estimate</strong>
            <span className="dash-muted">
              {totalSpaces(draft.counts)} spaces · updated {formatDateTime(draft.updatedAt)}
            </span>
          </div>
          <span className="dash-resume-total">{draftTotal != null ? formatGhs(draftTotal, 2) : "—"}</span>
          <Link className="dash-btn" href={`/quick-estimate?template=${draft.template}`}>
            Continue
          </Link>
        </section>
      ) : null}

      <div className="dash-grid">
        <div className="dash-left">
          <section className="dash-card dash-section">
            <div className="dash-section-head">
              <div>
                <h2>Start a New Estimate</h2>
                <p>Pick the closest starting point; every number can be changed after.</p>
              </div>
              <Link className="dash-link" href="/new-estimate">
                Open estimator <AppIcon name="arrow" size={14} />
              </Link>
            </div>
            <div className="dash-templates">
              {TEMPLATES.map((template) => (
                <Link
                  className="dash-template"
                  href={`/new-estimate?template=${template.code}`}
                  key={template.code}
                >
                  <AppIcon name={template.icon} size={26} />
                  <b>{template.label}</b>
                  <small>{template.note}</small>
                </Link>
              ))}
            </div>
          </section>

          <section className="dash-card dash-section">
            <div className="dash-section-head">
              <div>
                <h2>Recent Projects</h2>
                <p>Your latest saved estimates, priced at today&apos;s catalogue.</p>
              </div>
              <Link className="dash-link" href="/projects">
                View All Projects <AppIcon name="arrow" size={14} />
              </Link>
            </div>

            {recent.length ? (
              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th scope="col">#</th>
                      <th scope="col">Project Name</th>
                      <th scope="col">Template</th>
                      <th scope="col">Last Updated</th>
                      <th scope="col">Estimated Cost</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((project, index) => (
                      <tr key={project.id}>
                        <td className="dash-row-number">{index + 1}</td>
                        <td>
                          <Link className="dash-project-name" href={`/projects/${project.id}`}>
                            <AppIcon name={project.kind === "materials" ? "cart" : "home"} size={17} />
                            <span>{project.name}</span>
                          </Link>
                        </td>
                        <td>{estimateType(project)}</td>
                        <td title={formatDateTime(project.updatedAt ?? project.createdAt)}>
                          {formatDate(project.updatedAt ?? project.createdAt)}
                        </td>
                        <td className="dash-row-cost">{formatGhsOrNull(totalFor(project)) ?? "Pending"}</td>
                        <td>
                          <span className={isEstimated(project) ? "dash-pill is-estimated" : "dash-pill is-draft"}>
                            {statusLabel(project)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="dash-empty">
                <AppIcon name="folder" size={26} />
                <strong>No saved estimates yet</strong>
                <p>Start with a template above; it will appear here once you save it.</p>
                <Link className="dash-btn" href="/new-estimate">
                  Start an estimate
                </Link>
              </div>
            )}
          </section>
        </div>

        <aside className="dash-right">
          <section className="dash-card dash-panel">
            <h3>
              <AppIcon name="chart" size={19} /> Project Summary
            </h3>
            <p>A quick overview of your estimating activity.</p>
            <div className="dash-summary-row">
              <span>
                <AppIcon name="doc" size={17} /> Total Estimates
              </span>
              <b>{summary.count}</b>
            </div>
            <div className="dash-summary-row">
              <span>
                <AppIcon name="folder" size={17} /> Saved Projects
              </span>
              <b>{summary.saved}</b>
            </div>
            <div className="dash-summary-row">
              <span>
                <AppIcon name="cart" size={17} /> Catalogue Items
              </span>
              <b>{summary.catalogue == null ? "—" : summary.catalogue.toLocaleString("en-GH")}</b>
            </div>
            <div className="dash-summary-row">
              <span>
                <AppIcon name="trend" size={17} /> Avg. Project Cost
              </span>
              <b>{formatGhsOrNull(summary.average) ?? "—"}</b>
            </div>
          </section>

          <section className="dash-card dash-panel">
            <h3>
              <AppIcon name="chart" size={19} /> Estimate Activity
            </h3>
            <p>Estimates created over the last 6 months.</p>
            {summary.count ? (
              <>
                <div className="dash-chart" role="img" aria-label="Estimates created per month, last six months">
                  <div className="dash-chart-axis" aria-hidden="true">
                    <span>{chartMax}</span>
                    <span>{Math.round(chartMax / 2)}</span>
                    <span>0</span>
                  </div>
                  <div className="dash-bars">
                    {months.map((month, index) => (
                      <span
                        className="dash-bar-column"
                        key={`${month.label}-${index}`}
                        title={`${month.label}: ${month.count} estimate${month.count === 1 ? "" : "s"}`}
                      >
                        <i
                          className={index === months.length - 1 ? "is-current" : ""}
                          style={{ height: `${(month.count / chartMax) * 100}%` }}
                        />
                      </span>
                    ))}
                  </div>
                </div>
                <div className="dash-chart-months" aria-hidden="true">
                  {months.map((month, index) => (
                    <span key={`${month.label}-label-${index}`}>{month.label}</span>
                  ))}
                </div>
              </>
            ) : (
              <p className="dash-muted">Nothing to chart yet — create an estimate to start the trend.</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
