/** One look per idea category: an emoji and a soft color, used on idea cards and in the gift list. */
export const CATEGORY_STYLE: Record<string, { emoji: string; label: string; tile: string; text: string; dot: string }> = {
  practical: { emoji: "🧰", label: "Practical", tile: "bg-sky-100", text: "text-sky-800", dot: "bg-sky-500" },
  personal: { emoji: "💌", label: "Personal", tile: "bg-rose-100", text: "text-rose-800", dot: "bg-rose-500" },
  experience: { emoji: "🎟️", label: "Experience", tile: "bg-violet-100", text: "text-violet-800", dot: "bg-violet-500" },
  hobby: { emoji: "🎨", label: "For their hobby", tile: "bg-emerald-100", text: "text-emerald-800", dot: "bg-emerald-500" },
  treat: { emoji: "🍫", label: "A treat", tile: "bg-amber-100", text: "text-amber-800", dot: "bg-amber-500" },
};
export const DEFAULT_STYLE = { emoji: "🎁", label: "Gift", tile: "bg-gold/20", text: "text-forest", dot: "bg-gold" };
export const styleFor = (c?: string) => (c && CATEGORY_STYLE[c]) || DEFAULT_STYLE;

/** "Mom" -> "your mom"; "my nephew" stays as is. */
export const forWhom = (recipient: string) =>
  recipient.toLowerCase().startsWith("my ") ? recipient : `your ${recipient.toLowerCase()}`;
/** Title-case the first letter for list headings: "my nephew" -> "My nephew". */
export const personLabel = (p: string) => p.charAt(0).toUpperCase() + p.slice(1);
