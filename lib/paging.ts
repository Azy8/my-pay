/**
 * Supabase (PostgREST) returns at most `max_rows` rows per request (1000 by
 * default) and silently cuts the rest. Use this for anything that must see
 * every row (totals, reports, CSV): it keeps asking for the next batch.
 * The query passed in must have a stable order (e.g. occurred_at, then id).
 */
export const BATCH = 1000;
const HARD_CAP = 200_000; // safety stop so a bug can never loop forever

export async function fetchAll<T>(
  page: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: unknown; error: unknown }>,
): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; from < HARD_CAP; from += BATCH) {
    const { data, error } = await page(from, from + BATCH - 1);
    if (error) throw error;
    // rows are typed by the caller (supabase-js cannot infer a dynamic select)
    const rows = (data as T[] | null) ?? [];
    out.push(...rows);
    if (rows.length < BATCH) break; // last batch
  }
  return out;
}

/** Page numbers to show: 1 … 4 5 6 … 12 (null = gap) */
export function pageList(cur: number, last: number): (number | null)[] {
  const keep = new Set(
    [1, last, cur - 1, cur, cur + 1].filter((n) => n >= 1 && n <= last),
  );
  const sorted = [...keep].sort((a, b) => a - b);
  const out: (number | null)[] = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push(null);
    out.push(n);
  });
  return out;
}

/**
 * Make user search text safe for a PostgREST `or=(...)` filter: drop the
 * characters that have meaning in that syntax (comma, brackets, quotes,
 * backslash, wildcards) so input can never change the filter itself.
 */
export function safeTerm(s: string): string {
  return s
    .replace(/[,()"'\\*%]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}
