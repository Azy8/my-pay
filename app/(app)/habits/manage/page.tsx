"use client";

import { useState } from "react";
import Link from "next/link";
import { HabitSheet } from "@/components/HabitSheet";
import { useHabits } from "@/components/useHabits";
import { ErrorBox, Icon, ICONS, Loading } from "@/components/ui";
import { daysText, type Habit, hhmm, isDue } from "@/lib/habits";

/** Every checklist item (today's and other days'), tap to edit or delete. */
export default function HabitsManagePage() {
  const { data, err, reload } = useHabits(0);
  const [edit, setEdit] = useState<Habit | null>(null);

  if (!data) return <Loading />;
  const now = new Date();

  return (
    <div className="flex flex-col gap-3.5 md:max-w-[720px]">
      <div className="bg-panel flex items-center justify-between gap-3">
        <h1 className="text-[22px] font-bold md:text-2xl">ລາຍການທັງໝົດ</h1>
        <span className="text-[13px] text-muted">
          {data.habits.length} ລາຍການ
        </span>
      </div>

      {err && <ErrorBox msg={err} />}

      {!data.habits.length ? (
        <div className="rounded-2xl border border-dashed border-line bg-white p-8 text-center text-sm text-muted">
          ຍັງບໍ່ມີລາຍການ
          <div className="mt-3">
            <Link
              href="/habits/add"
              className="inline-flex h-11 items-center rounded-xl border border-ac bg-white px-4 text-sm font-semibold text-ac hover:bg-ac/10"
            >
              + ເພີ່ມລາຍການ
            </Link>
          </div>
        </div>
      ) : (
        <div className="bg-panel flex flex-col gap-2">
          {data.habits.map((h) => (
            <button
              key={h.id}
              type="button"
              onClick={() => setEdit(h)}
              className="flex items-center gap-3 rounded-[14px] border border-line bg-white px-3.5 py-3 text-left transition-colors hover:border-ink"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-semibold">
                  {h.title}
                </div>
                <div className="truncate text-xs text-muted">
                  {daysText(h.days)}
                  {h.remind_at && ` · ເຕືອນ ${hhmm(h.remind_at)}`}
                  {isDue(h, now) && " · ມີມື້ນີ້"}
                </div>
              </div>
              <Icon d={ICONS.edit} size={18} width={1.8} />
            </button>
          ))}
        </div>
      )}

      {edit && (
        <HabitSheet
          habit={edit}
          onClose={() => setEdit(null)}
          onChanged={reload}
        />
      )}
    </div>
  );
}
