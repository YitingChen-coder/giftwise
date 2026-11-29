"use client";

import Icon from "./Icon";

/** "← Back" plus a breadcrumb trail, like a shop's category path. */
export default function Crumbs({ trail, onBack }: { trail: { label: string; onClick?: () => void }[]; onBack: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
      <button
        type="button"
        onClick={onBack}
        className="btn btn-secondary py-1.5 pl-3 pr-4"
      >
        <Icon name="arrowLeft" /> Back
      </button>
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1.5 text-muted">
          {trail.map((t, i) => (
            <li key={t.label} className="flex items-center gap-1.5">
              {i > 0 && <Icon name="chevronRight" className="h-3.5 w-3.5 text-muted/70" />}
              {t.onClick ? (
                <button type="button" onClick={t.onClick} className="underline-offset-4 hover:text-forest hover:underline">
                  {t.label}
                </button>
              ) : (
                <span aria-current="page" className="font-medium text-charcoal">
                  {t.label}
                </span>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}
