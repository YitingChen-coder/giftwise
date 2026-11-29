/** Keep only a single emoji (no text, no markup). Anything else returns undefined and the UI uses the category icon. */
export function cleanIcon(raw: string): string | undefined {
  const first = [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(raw.trim())][0]?.segment ?? "";
  return /\p{Extended_Pictographic}/u.test(first) && first.length <= 16 ? first : undefined;
}
