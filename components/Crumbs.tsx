"use client";

/** "← Back" plus a breadcrumb trail, like a shop's category path. */
export default function Crumbs({ trail, onBack }: { trail: { label: string; onClick?: () => void }[]; onBack: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 font-semibold text-forest shadow-sm ring-1 ring-line transition hover:ring-forest/50"
      >
        <span aria-hidden>←</span> Back
      </button>
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1.5 text-muted">
          {trail.map((t, i) => (
            <li key={t.label} className="flex items-center gap-1.5">
              {i > 0 && <span aria-hidden>›</span>}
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
