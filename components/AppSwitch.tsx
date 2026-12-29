"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { HABITS_CHANGED } from "@/components/HabitReminder";
import { Icon, ICONS } from "@/components/ui";
import { dayKey, isDue, loadHabits } from "@/lib/habits";

/** Number of checklist items still open today (0 if the tables do not exist yet). */
function useHabitsLeft() {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    let alive = true;
    const load = () =>
      loadHabits(1).then(
        ({ habits, logs }) => {
          if (!alive) return;
          const now = new Date();
          const done = new Set(
            logs.filter((l) => l.day === dayKey(now)).map((l) => l.habit_id),
          );
          setLeft(
            habits.filter((h) => isDue(h, now) && !done.has(h.id)).length,
          );
        },
        () => {
          // habits.sql not run yet: no badge
        },
      );
    load();
    window.addEventListener(HABITS_CHANGED, load);
    return () => {
      alive = false;
      window.removeEventListener(HABITS_CHANGED, load);
    };
  }, []);
  return left;
}

/**
 * Switch between the two parts of the site: money tracker and checklist.
 * Each part has its own menu; this is the only link between them.
 */
export function AppSwitch({ habits }: { habits: boolean }) {
  const left = useHabitsLeft();
  const item =
    "flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-[10px] px-2 text-[13px] font-semibold transition-colors";
  const on = "bg-white text-ink shadow-[0_1px_3px_rgba(42,42,42,0.15)]";
  const off = "text-muted hover:text-ink";
  return (
    <nav aria-label="ສະຫຼັບໜ້າ" className="seg flex gap-1 rounded-xl bg-soft p-1">
      <Link
        href="/"
        aria-current={!habits ? "page" : undefined}
        className={`${item} ${!habits ? on : off}`}
      >
        <Icon d={ICONS.wallet} size={17} />
        <span className="truncate">ລາຍຮັບ-ຈ່າຍ</span>
      </Link>
      <Link
        href="/habits"
        aria-current={habits ? "page" : undefined}
        aria-label={left ? `ສິ່ງທີ່ຕ້ອງເຮັດ, ເຫຼືອ ${left} ລາຍການມື້ນີ້` : undefined}
        className={`${item} ${habits ? on : off}`}
      >
        <Icon d={ICONS.checklist} size={17} />
        <span className="truncate">ສິ່ງທີ່ຕ້ອງເຮັດ</span>
        {left > 0 && (
          <span className="flex h-5 min-w-5 flex-none items-center justify-center rounded-full bg-exp px-1 text-[11px] font-bold text-white">
            {left}
          </span>
        )}
      </Link>
    </nav>
  );
}
