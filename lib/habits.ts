import { supabase } from "@/lib/supabase";

export interface Habit {
  id: string;
  title: string;
  /** weekday bits: Sunday = 1 … Saturday = 64 (JS getDay() order); 127 = every day */
  days: number;
  /** "HH:MM:SS" or null */
  remind_at: string | null;
  sort: number;
  created_at: string;
}

export interface HabitLog {
  id: string;
  habit_id: string;
  /** "YYYY-MM-DD" */
  day: string;
  done_at: string;
}

export const EVERY_DAY = 127;
export const HABIT_SELECT = "id,title,days,remind_at,sort,created_at";
export const LOG_SELECT = "id,habit_id,day,done_at";

/** Monday-first order for display; `bit` matches JS getDay() */
export const WEEKDAYS = [
  { bit: 1 << 1, short: "ຈ", long: "ຈັນ" },
  { bit: 1 << 2, short: "ອ", long: "ອັງຄານ" },
  { bit: 1 << 3, short: "ພ", long: "ພຸດ" },
  { bit: 1 << 4, short: "ພຫ", long: "ພະຫັດ" },
  { bit: 1 << 5, short: "ສຸ", long: "ສຸກ" },
  { bit: 1 << 6, short: "ສ", long: "ເສົາ" },
  { bit: 1 << 0, short: "ອາ", long: "ອາທິດ" },
];

const pad = (n: number) => String(n).padStart(2, "0");

/** Local calendar day as "YYYY-MM-DD" */
export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

/** Is the habit planned for this date (weekday + not before it was created)? */
export function isDue(h: Habit, d: Date): boolean {
  if (!(h.days & (1 << d.getDay()))) return false;
  return dayKey(d) >= dayKey(new Date(h.created_at));
}

/** "ທຸກມື້", "ຈ-ສຸ" style text for the chosen weekdays */
export function daysText(days: number): string {
  if (days === EVERY_DAY) return "ທຸກມື້";
  const weekdays = WEEKDAYS.slice(0, 5).reduce((a, w) => a | w.bit, 0);
  if (days === weekdays) return "ຈັນ – ສຸກ";
  if (days === (EVERY_DAY & ~weekdays)) return "ເສົາ – ອາທິດ";
  return WEEKDAYS.filter((w) => days & w.bit)
    .map((w) => w.short)
    .join(" · ");
}

/** "07:30:00" -> "07:30" */
export function hhmm(t: string | null): string {
  return t ? t.slice(0, 5) : "";
}

/** Load all habits and the logs of the last `daysBack` days. RLS limits rows to the current user. */
export async function loadHabits(daysBack: number) {
  const since = dayKey(addDays(new Date(), -daysBack));
  const [h, l] = await Promise.all([
    supabase
      .from("habits")
      .select(HABIT_SELECT)
      .order("sort")
      .order("created_at"),
    supabase
      .from("habit_logs")
      .select(LOG_SELECT)
      .gte("day", since)
      .order("day", { ascending: false }),
  ]);
  if (h.error) throw h.error;
  if (l.error) throw l.error;
  return {
    habits: (h.data as Habit[]) ?? [],
    logs: (l.data as HabitLog[]) ?? [],
  };
}

/** Days in a row (ending today, or yesterday if today is not done yet) the habit was done when due. */
export function streak(h: Habit, done: Set<string>, today: Date): number {
  let n = 0;
  let d = today;
  // today still open: start counting from yesterday
  if (isDue(h, d) && !done.has(`${h.id}|${dayKey(d)}`)) d = addDays(d, -1);
  for (let i = 0; i < 400; i++, d = addDays(d, -1)) {
    if (dayKey(d) < dayKey(new Date(h.created_at))) break;
    if (!isDue(h, d)) continue; // rest day: does not break the streak
    if (!done.has(`${h.id}|${dayKey(d)}`)) break;
    n++;
  }
  return n;
}
