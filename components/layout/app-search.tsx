"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { PROJECT_TYPES } from "@/lib/estimate-model";
import { SAVED_EVENT, listSavedEstimates } from "@/lib/storage/saved-estimates";
import type { SavedEstimate } from "@/lib/types";
import { AppIcon, type AppIconName } from "@/components/ui/app-icon";

type MaterialHit = {
  id: string;
  name: string;
  category: string;
  unit: string;
};

type SearchItem = {
  key: string;
  title: string;
  subtitle: string;
  href: string;
  icon: AppIconName;
  accent?: boolean;
};

type SearchGroup = {
  label: string;
  items: SearchItem[];
};

/**
 * Global search for the app: saved projects come from this browser, project types
 * from the estimate model and materials from the catalogue through /api/search.
 */
export function AppSearch() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [projects, setProjects] = useState<SavedEstimate[]>([]);
  const [materials, setMaterials] = useState<MaterialHit[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return;
    const sync = () => setProjects(listSavedEstimates());
    sync();
    window.addEventListener(SAVED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SAVED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const term = query.trim();
    if (term.length < 2) {
      setMaterials([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(term)}`, {
          signal: controller.signal,
        });
        const body = (await response.json()) as { materials?: MaterialHit[] };
        if (!controller.signal.aborted) {
          setMaterials(Array.isArray(body.materials) ? body.materials : []);
        }
      } catch {
        if (!controller.signal.aborted) setMaterials([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  useEffect(() => {
    setActive(0);
  }, [query, materials.length]);

  const groups = useMemo<SearchGroup[]>(() => {
    const term = query.trim().toLowerCase();
    const matchingProjects = projects
      .filter((project) =>
        term
          ? `${project.name} ${project.detail} ${project.code ?? ""}`.toLowerCase().includes(term)
          : true,
      )
      .slice(0, term ? 5 : 3);
    const matchingTemplates = Object.values(PROJECT_TYPES)
      .filter((template) =>
        term ? `${template.label} ${template.code} ${template.kind}`.toLowerCase().includes(term) : true,
      )
      .slice(0, term ? 5 : 4);
    const matchingMaterials = term.length >= 2 ? materials.slice(0, 5) : [];

    return [
      {
        label: term ? "Saved projects" : "Continue a project",
        items: matchingProjects.map((project) => ({
          key: `project-${project.id}`,
          title: project.name,
          subtitle: `${project.detail}${project.code ? ` · ${project.code}` : ""}`,
          href: `/projects/${project.id}`,
          icon: "folder" as AppIconName,
        })),
      },
      {
        label: "Project types",
        items: matchingTemplates.map((template) => ({
          key: `template-${template.code}`,
          title: template.label,
          subtitle: template.kind === "home" ? "Home · start a new estimate" : "Commercial · start a new estimate",
          href: `/quick-estimate?template=${encodeURIComponent(template.code)}&fresh=1`,
          icon: "home" as AppIconName,
        })),
      },
      {
        label: "Catalogue",
        items: matchingMaterials.map((material) => ({
          key: `material-${material.id}`,
          title: material.name,
          subtitle: `${material.category}${material.unit && material.unit !== "No." ? ` · per ${material.unit}` : ""}`,
          href: `/catalogue/${material.id}`,
          icon: "shop" as AppIconName,
        })),
      },
    ].filter((group) => group.items.length);
  }, [projects, query, materials]);

  const flat = useMemo(() => groups.flatMap((group) => group.items), [groups]);

  const close = () => {
    setOpen(false);
    setQuery("");
    setMaterials([]);
    setActive(0);
  };

  const go = (item: SearchItem) => {
    close();
    router.push(item.href);
  };

  const submit = () => {
    const term = query.trim();
    if (!term) return;
    if (flat[active]) {
      go(flat[active]);
      return;
    }
    close();
    router.push(`/dashboard/catalogue?q=${encodeURIComponent(term)}`);
  };

  return (
    <>
      <button type="button" className="app-search-trigger" onClick={() => setOpen(true)}>
        <AppIcon name="search" size={19} />
        <span>Search projects, materials, templates...</span>
        <kbd>Ctrl K</kbd>
      </button>

      {open ? (
        <div
          className="app-search-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <div className="app-search-dialog" role="dialog" aria-modal="true" aria-label="Search ESTIMO">
            <form
              className="app-search-field"
              onSubmit={(event) => {
                event.preventDefault();
                submit();
              }}
            >
              <AppIcon name="search" size={20} />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.preventDefault();
                    close();
                  }
                  if (event.key === "ArrowDown" && flat.length) {
                    event.preventDefault();
                    setActive((current) => (current + 1) % flat.length);
                  }
                  if (event.key === "ArrowUp" && flat.length) {
                    event.preventDefault();
                    setActive((current) => (current - 1 + flat.length) % flat.length);
                  }
                }}
                placeholder="Search projects, materials, templates..."
                aria-label="Search projects, materials and templates"
                autoComplete="off"
              />
              {loading ? <span className="app-search-spinner" aria-label="Searching" /> : null}
              <button type="button" className="app-search-cancel" onClick={close}>
                Esc
              </button>
            </form>

            <div className="app-search-results">
              {flat.length ? (
                groups.map((group) => (
                  <div key={group.label}>
                    <p className="app-search-group">{group.label}</p>
                    {group.items.map((item) => {
                      const index = flat.indexOf(item);
                      return (
                        <button
                          key={item.key}
                          type="button"
                          className={index === active ? "app-result is-active" : "app-result"}
                          onMouseEnter={() => setActive(index)}
                          onClick={() => go(item)}
                        >
                          <span className={item.icon === "folder" ? "app-result-icon is-project" : "app-result-icon"}>
                            <AppIcon name={item.icon} size={17} />
                          </span>
                          <span className="app-result-copy">
                            <strong>{item.title}</strong>
                            <small>{item.subtitle}</small>
                          </span>
                          <AppIcon name="arrow" size={15} className="app-result-arrow" />
                        </button>
                      );
                    })}
                  </div>
                ))
              ) : (
                <div className="app-search-empty">
                  <strong>No matches for “{query.trim()}”</strong>
                  <p>
                    Try a project name, a template or a material.{" "}
                    <button
                      type="button"
                      className="link-button"
                      onClick={() => {
                        const term = query.trim();
                        close();
                        router.push(`/dashboard/catalogue?q=${encodeURIComponent(term)}`);
                      }}
                    >
                      Search the catalogue
                    </button>
                  </p>
                </div>
              )}
            </div>

            <div className="app-search-foot">
              <span>
                <kbd>↑</kbd>
                <kbd>↓</kbd> to move
              </span>
              <span>
                <kbd>Enter</kbd> to open
              </span>
              <span>
                <kbd>Esc</kbd> to close
              </span>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
