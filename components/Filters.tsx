"use client";

import Icon from "./Icon";

/**
 * Shop-style filter sidebar: groups of checkboxes with counts (price range, condition, kind…).
 * Within a group options are OR; across groups they are AND; an empty group means "any".
 */
export type FacetGroup = { key: string; title: string; options: { value: string; label: string; count: number; dot?: string }[] };
export type Selected = Record<string, string[]>;

export const PRICE_BUCKETS = [
  { value: "u25", label: "Under $25", min: 0, max: 25 },
  { value: "25-50", label: "$25 to $50", min: 25, max: 50 },
  { value: "50-100", label: "$50 to $100", min: 50, max: 100 },
  { value: "100-200", label: "$100 to $200", min: 100, max: 200 },
  { value: "200+", label: "$200 & above", min: 200, max: Infinity },
] as const;
export const bucketOf = (price: number) => PRICE_BUCKETS.find((b) => price >= b.min && price < b.max)?.value ?? "200+";

/** Price-range facet with counts, only for ranges that have something in them. */
export function priceFacet(prices: number[]): FacetGroup {
  return {
    key: "price",
    title: "Price",
    options: PRICE_BUCKETS.map((b) => ({ value: b.value, label: b.label, count: prices.filter((p) => bucketOf(p) === b.value).length })).filter(
      (o) => o.count > 0,
    ),
  };
}

export const passes = (selected: Selected, values: Record<string, string>) =>
  Object.entries(selected).every(([k, vs]) => !vs.length || vs.includes(values[k]));

export const toggle = (selected: Selected, key: string, value: string): Selected => {
  const cur = selected[key] ?? [];
  return { ...selected, [key]: cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value] };
};

export default function FilterPanel({
  groups,
  selected,
  onChange,
  title = "Filter",
}: {
  groups: FacetGroup[];
  selected: Selected;
  onChange: (s: Selected) => void;
  title?: string;
}) {
  const active = Object.values(selected).some((v) => v.length);
  const shown = groups.filter((g) => g.options.length > 1 || (selected[g.key]?.length ?? 0) > 0);
  if (!shown.length) return null;
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-charcoal">
          <Icon name="list" className="h-4 w-4 text-muted" /> {title}
        </p>
        {active && (
          <button type="button" onClick={() => onChange({})} className="text-xs font-semibold text-burgundy underline-offset-4 hover:underline">
            Clear all
          </button>
        )}
      </div>
      <div className="mt-3 space-y-4">
        {shown.map((g) => (
          <fieldset key={g.key}>
            <legend className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">{g.title}</legend>
            <ul className="mt-1.5 space-y-0.5">
              {g.options.map((o) => {
                const on = selected[g.key]?.includes(o.value) ?? false;
                return (
                  <li key={o.value}>
                    <label className="flex items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-sm text-charcoal hover:bg-forest/5">
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => onChange(toggle(selected, g.key, o.value))}
                        className="h-4 w-4 accent-[var(--forest)]"
                      />
                      {o.dot && <span aria-hidden className={`h-2 w-2 rounded-full ${o.dot}`} />}
                      <span className="flex-1">{o.label}</span>
                      <span className="text-xs text-muted">{o.count}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        ))}
      </div>
    </div>
  );
}
