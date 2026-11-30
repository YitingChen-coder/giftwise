import Icon from "./Icon";

const LABELS = ["Describe them", "Choose ideas", "Compare prices"];

/** Where you are in the gift finder: one stage at a time. Static progress, not navigation. */
export default function Steps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol aria-label={`Step ${current} of 3: ${LABELS[current - 1]}`} className="flex items-center gap-2 text-xs sm:text-sm">
      {LABELS.map((l, i) => {
        const n = i + 1;
        const done = n < current;
        const now = n === current;
        return (
          <li key={l} aria-current={now ? "step" : undefined} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden className={`h-px w-4 sm:w-8 ${done || now ? "bg-forest/50" : "bg-line"}`} />}
            <span
              className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${
                done ? "bg-forest/15 text-forest" : now ? "bg-forest text-ivory" : "bg-line/70 text-muted"
              }`}
            >
              {done ? <Icon name="check" className="h-3.5 w-3.5" /> : n}
            </span>
            <span className={`whitespace-nowrap ${now ? "font-semibold text-charcoal" : "text-muted"} ${now ? "" : "hidden sm:inline"}`}>{l}</span>
          </li>
        );
      })}
    </ol>
  );
}
