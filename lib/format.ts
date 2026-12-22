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

export function monthRange(year: number, month: number) {
  return {
    from: new Date(year, month, 1).toISOString(),
    to: new Date(year, month + 1, 1).toISOString(),
  };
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
