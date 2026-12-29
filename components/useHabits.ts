"use client";

import { useEffect, useState } from "react";
import {
  HABITS_CHANGED,
  notifyHabitsChanged,
} from "@/components/HabitReminder";
import { type Habit, type HabitLog, loadHabits } from "@/lib/habits";
import { errCode } from "@/lib/supabase";

/** Loads checklist items + recent logs; reloads after any change anywhere in the app. */
export function useHabits(daysBack: number) {
  const [data, setData] = useState<{
    habits: Habit[];
    logs: HabitLog[];
  } | null>(null);
  const [err, setErr] = useState("");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    loadHabits(daysBack).then(
      (d) => {
        if (!alive) return;
        setErr("");
        setData(d);
      },
      (e) => {
        if (!alive) return;
        console.error("load habits failed", e);
        // 42P01 / PGRST205 = tables not created yet (habits.sql not run)
        const missing = /42P01|PGRST205/.test(errCode(e));
        setErr(
          missing
            ? "ຍັງບໍ່ໄດ້ສ້າງຕາຕະລາງ: ກະລຸນາເອົາ supabase/habits.sql ໄປ Run ໃນ Supabase"
            : `ໂຫຼດຂໍ້ມູນບໍ່ສຳເລັດ ${errCode(e)}`,
        );
        setData({ habits: [], logs: [] });
      },
    );
    return () => {
      alive = false;
    };
  }, [daysBack, tick]);

  useEffect(() => {
    const on = () => setTick((t) => t + 1);
    window.addEventListener(HABITS_CHANGED, on);
    return () => window.removeEventListener(HABITS_CHANGED, on);
  }, []);

  /** reload here and tell the rest of the app (badge, reminders) */
  const reload = () => notifyHabitsChanged();

  return { data, err, reload };
}
