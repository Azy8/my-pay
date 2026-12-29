"use client";

import { useState } from "react";
import { useHabits } from "@/components/useHabits";
import { ErrorBox, Loading, Segmented } from "@/components/ui";
import {
  addDays,
  dayKey,
  daysText,
  isDue,
  streak,
  WEEKDAYS,
} from "@/lib/habits";

type Span = "7" | "30";

/** Checklist summary: how often each item was done in the last 7 / 30 days. */
export default function HabitsSummaryPage() {
  const { data, err } = useHabits(60);
  const [span, setSpan] = useState<Span>("7");

  if (!data) return <Loading />;

  const n = Number(span);
  const now = new Date();
  const done = new Set(data.logs.map((l) => `${l.habit_id}|${l.day}`));
  const daysList = Array.from({ length: n }, (_, i) =>
    addDays(now, -(n - 1 - i)),
  );
  const perDay = daysList.map((d) => {
    const due = data.habits.filter((h) => isDue(h, d));
    const ok = due.filter((h) => done.has(`${h.id}|${dayKey(d)}`)).length;
    return { d, due: due.length, ok };
  });
  const totalDue = perDay.reduce((a, x) => a + x.due, 0);
  const totalOk = perDay.reduce((a, x) => a + x.ok, 0);
  const perHabit = data.habits.map((h) => {
    const due = daysList.filter((d) => isDue(h, d));
    const ok = due.filter((d) => done.has(`${h.id}|${dayKey(d)}`)).length;
    return { h, due: due.length, ok, streak: streak(h, done, now) };
  });

  return (
    <div className="flex flex-col gap-3.5 md:max-w-[720px]">
      <div className="bg-panel flex items-center justify-between gap-3">
        <h1 className="text-[22px] font-bold md:text-2xl">ສະຫຼຸບ</h1>
        <div className="w-[180px]">
          <Segmented
            value={span}
            onChange={setSpan}
            options={[
              ["7", "7 ມື້"],
              ["30", "30 ມື້"],
            ]}
            size="sm"
          />
        </div>
      </div>

      {err && <ErrorBox msg={err} />}

      {!data.habits.length ? (
        <div className="rounded-2xl border border-dashed border-line bg-white p-8 text-center text-sm text-muted">
          ຍັງບໍ່ມີຂໍ້ມູນ · ເພີ່ມລາຍການກ່ອນ
        </div>
      ) : (
        <>
          <div className="rounded-2xl border border-line bg-white p-3.5">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-semibold">ເຮັດສຳເລັດ</span>
              <span className="text-[13px] text-muted">
                {totalOk} / {totalDue} ຄັ້ງ
              </span>
            </div>
            <div className="mt-1 text-[28px] font-bold text-ac">
              {totalDue ? Math.round((totalOk / totalDue) * 100) : 0}%
            </div>
            {/* one bar per day */}
            <div
              className="mt-2 flex h-20 items-end gap-[3px]"
              role="img"
              aria-label={`ສຳເລັດ ${totalOk} ຈາກ ${totalDue} ຄັ້ງ ໃນ ${n} ມື້`}
            >
              {perDay.map((x) => (
                <div
                  key={dayKey(x.d)}
                  title={`${x.d.getDate()}/${x.d.getMonth() + 1}: ${x.ok}/${x.due}`}
                  className="flex h-full min-w-0 flex-1 items-end rounded-[3px] bg-soft"
                >
                  <div
                    className="w-full rounded-[3px] bg-ac"
                    style={{
                      height: `${x.due ? Math.round((x.ok / x.due) * 100) : 0}%`,
                    }}
                  />
                </div>
              ))}
            </div>
            {n === 7 && (
              <div className="mt-1 flex gap-[3px] text-center text-[11px] text-muted">
                {perDay.map((x) => (
                  <span key={dayKey(x.d)} className="min-w-0 flex-1">
                    {WEEKDAYS.find((w) => w.bit === 1 << x.d.getDay())?.short}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="bg-panel flex flex-col gap-2">
            <div className="text-[15px] font-bold">ແຕ່ລະລາຍການ</div>
            {perHabit.map(({ h, due, ok, streak: s }) => {
              const p = due ? Math.round((ok / due) * 100) : 0;
              return (
                <div
                  key={h.id}
                  className="rounded-2xl border border-line bg-white px-3.5 py-3"
                >
                  <div className="flex items-baseline justify-between gap-3 text-[13px]">
                    <span className="min-w-0 truncate font-semibold">
                      {h.title}
                    </span>
                    <span className="flex-none text-muted">
                      {ok}/{due} · {p}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 rounded bg-soft">
                    <div
                      className="h-2 rounded bg-ac"
                      style={{ width: `${p}%` }}
                    />
                  </div>
                  <div className="mt-1 text-xs text-muted">
                    {s > 0 ? `ຕິດຕໍ່ກັນ ${s} ມື້` : "ຍັງບໍ່ມີຕິດຕໍ່ກັນ"} · {daysText(h.days)}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
