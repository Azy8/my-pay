import type { Transaction } from "./types";

/** 8000000 -> "8.000.000" (Lao style thousand separator) */
export function money(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** "8.000.000" -> 8000000 ; returns NaN on bad input */
export function parseMoney(s: string): number {
  const digits = s.replace(/\D/g, "");
  return digits ? Number(digits) : NaN;
}

export const LAO_MONTHS = [
  "ມັງກອນ",
  "ກຸມພາ",
  "ມີນາ",
  "ເມສາ",
  "ພຶດສະພາ",
  "ມິຖຸນາ",
  "ກໍລະກົດ",
  "ສິງຫາ",
  "ກັນຍາ",
  "ຕຸລາ",
  "ພະຈິກ",
  "ທັນວາ",
];

const pad = (n: number) => String(n).padStart(2, "0");

export function timeOf(iso: string): string {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function dateShort(iso: string): string {
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
}

export function dateFull(iso: string): string {
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} · ${timeOf(iso)}`;
}

export function startOfDay(d = new Date()): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** value for <input type="datetime-local"> */
export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** The user's month start day, always a safe 1-31 (defaults to 1). */
export function monthStartDay(
  p: { month_start?: number } | null | undefined,
): number {
  const v = Number(p?.month_start);
  return Number.isInteger(v) && v >= 1 && v <= 31 ? v : 1;
}

/** `day` in month (y, m), clamped to that month's last day (e.g. 31 -> 28 Feb). */
function dayIn(y: number, m: number, day: number): Date {
  const last = new Date(y, m + 1, 0).getDate();
  return new Date(y, m, Math.min(day, last));
}

/**
 * The budget month that contains `date`, named by the calendar month it starts in.
 * startDay 25: 10 Jan -> {Dec}, 25 Jan -> {Jan}. startDay 1 = normal calendar month.
 */
export function cycleOf(
  date: Date,
  startDay: number,
  shift = 0,
): { y: number; m: number } {
  let y = date.getFullYear();
  let m = date.getMonth();
  if (date < dayIn(y, m, startDay)) m -= 1;
  const d = new Date(y, m + shift, 1);
  y = d.getFullYear();
  m = d.getMonth();
  return { y, m };
}

/** Start (inclusive) and end (exclusive) of the budget month that starts in (y, m). */
export function cycleRange(y: number, m: number, startDay: number) {
  return { start: dayIn(y, m, startDay), end: dayIn(y, m + 1, startDay) };
}

export function monthRange(year: number, month: number, startDay = 1) {
  const { start, end } = cycleRange(year, month, startDay);
  return { from: start.toISOString(), to: end.toISOString() };
}

/** "ທັນວາ 2026" for calendar months, otherwise "25/12 – 24/01/2027". */
export function cycleLabel(y: number, m: number, startDay: number): string {
  if (startDay === 1) return `${LAO_MONTHS[m]} ${y}`;
  const { start, end } = cycleRange(y, m, startDay);
  const last = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 1);
  const dm = (d: Date) =>
    `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
  return `${dm(start)} – ${dm(last)}/${last.getFullYear()}`;
}

export function catName(t: Transaction): string {
  return t.categories?.name ?? "ບໍ່ມີໝວດ";
}

export interface CatSum {
  name: string;
  amount: number;
  pct: number;
}

/** Group expenses by category, biggest first */
/** Totals per category for one type (expense by default), largest first */
export function sumByCategory(
  txs: Transaction[],
  type: "exp" | "inc" = "exp",
): CatSum[] {
  const map = new Map<string, number>();
  let total = 0;
  for (const t of txs) {
    if (t.type !== type) continue;
    total += t.amount;
    const k = catName(t);
    map.set(k, (map.get(k) ?? 0) + t.amount);
  }
  return [...map.entries()]
    .map(([name, amount]) => ({
      name,
      amount,
      pct: total ? Math.round((amount / total) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

export function totals(txs: Pick<Transaction, "type" | "amount">[]) {
  let inc = 0;
  let exp = 0;
  for (const t of txs) {
    if (t.type === "inc") inc += t.amount;
    else exp += t.amount;
  }
  return { inc, exp, left: inc - exp };
}

/** Always the full span, e.g. "01/12/2026 – 31/12/2026" or "25/12/2026 – 24/01/2027". */
export function cycleSpan(y: number, m: number, startDay: number): string {
  const { start, end } = cycleRange(y, m, startDay);
  const last = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 1);
  const f = (d: Date) =>
    `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
  return `${f(start)} – ${f(last)}`;
}
