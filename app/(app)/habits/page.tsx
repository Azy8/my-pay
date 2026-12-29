"use client";

import { useState } from "react";
import Link from "next/link";
import { HabitSheet } from "@/components/HabitSheet";
import { useFeedback } from "@/components/feedback";
import { useHabits } from "@/components/useHabits";
import { ErrorBox, Icon, ICONS, Loading } from "@/components/ui";
import {
  dayKey,
  daysText,
  type Habit,
  hhmm,
  isDue,
  streak,
  WEEKDAYS,
} from "@/lib/habits";
import { errCode, supabase } from "@/lib/supabase";

const timeOf = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

/** Checklist home: today's items, confirm each one when done. */
export default function HabitsTodayPage() {
  const { toast, confirm } = useFeedback();
  const { data, err, reload } = useHabits(60);
  const [edit, setEdit] = useState<Habit | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!data) return <Loading />;

  const now = new Date();
  const today = dayKey(now);
  const done = new Set(data.logs.map((l) => `${l.habit_id}|${l.day}`));
  const logToday = new Map(
    data.logs.filter((l) => l.day === today).map((l) => [l.habit_id, l]),
  );
  const dueToday = data.habits.filter((h) => isDue(h, now));
  const doneCount = dueToday.filter((h) => logToday.has(h.id)).length;
  const pct = dueToday.length
    ? Math.round((doneCount / dueToday.length) * 100)
    : 0;

  async function markDone(h: Habit) {
    const ok = await confirm({
      title: "ຢືນຢັນວ່າເຮັດແລ້ວ?",
      message: h.title,
      confirmText: "ເຮັດແລ້ວ",
    });
    if (!ok) return;
    setBusyId(h.id);
    const { error } = await supabase
      .from("habit_logs")
      .insert({ habit_id: h.id, day: today });
    setBusyId(null);
    // 23505 = already logged today (e.g. from another device): treat as done
    if (error && error.code !== "23505") {
      console.error("log habit failed", error);
      toast(`ບັນທຶກບໍ່ສຳເລັດ ${errCode(error)}`, "error");
      return;
    }
    toast(`ສຳເລັດ: ${h.title}`);
    reload();
  }

  async function undo(h: Habit) {
    const log = logToday.get(h.id);
    if (!log) return;
    const ok = await confirm({
      title: "ຍົກເລີກວ່າເຮັດແລ້ວ?",
      message: h.title,
      confirmText: "ຍົກເລີກ",
      cancelText: "ບໍ່",
      danger: true,
    });
    if (!ok) return;
    setBusyId(h.id);
    const { error } = await supabase
      .from("habit_logs")
      .delete()
      .eq("id", log.id);
    setBusyId(null);
    if (error) {
      console.error("undo habit failed", error);
      toast(`ຍົກເລີກບໍ່ສຳເລັດ ${errCode(error)}`, "error");
      return;
    }
    toast("ຍົກເລີກແລ້ວ");
    reload();
  }

  const weekday = WEEKDAYS.find((w) => w.bit === 1 << now.getDay())?.long;
  const date = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`;

  return (
    <div className="flex flex-col gap-3.5 md:max-w-[720px]">
      <div className="bg-panel">
        <h1 className="text-[22px] font-bold md:text-2xl">ມື້ນີ້</h1>
        <div className="text-[13px] text-muted">
          ວັນ{weekday} {date}
        </div>
      </div>

      {err && <ErrorBox msg={err} />}

      {!data.habits.length ? (
        <div className="rounded-2xl border border-dashed border-line bg-white p-8 text-center text-sm text-muted">
          ຍັງບໍ່ມີລາຍການ · ເພີ່ມສິ່ງທີ່ຢາກເຮັດ ເຊັ່ນ ອອກກຳລັງກາຍ, ຮຽນ, ອ່ານປຶ້ມ
          <div className="mt-3">
            <Link
              href="/habits/add"
              className="inline-flex h-11 items-center rounded-xl border border-ac bg-white px-4 text-sm font-semibold text-ac hover:bg-ac/10"
            >
              + ເພີ່ມລາຍການທຳອິດ
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="rounded-2xl bg-ac px-[18px] pt-4 pb-4 text-white">
            <div className="flex items-baseline justify-between">
              <span className="text-[13px] opacity-90">ຄວາມຄືບໜ້າມື້ນີ້</span>
              <span className="text-[13px] font-semibold">{pct}%</span>
            </div>
            <div className="mt-1 text-[26px] font-bold">
              {dueToday.length
                ? `${doneCount} / ${dueToday.length} ສຳເລັດ`
                : "ມື້ນີ້ບໍ່ມີລາຍການ"}
            </div>
            <div className="mt-2.5 h-2 rounded bg-white/25">
              <div
                className="h-2 rounded bg-white transition-[width]"
                style={{ width: `${pct}%` }}
              />
            </div>
            {dueToday.length > 0 && doneCount === dueToday.length && (
              <div className="mt-2 text-[13px] font-semibold">
                ເກັ່ງຫຼາຍ! ເຮັດຄົບທຸກລາຍການແລ້ວ
              </div>
            )}
          </div>

          {dueToday.length > 0 ? (
            <div className="bg-panel flex flex-col gap-2">
              <div className="text-[15px] font-bold">ລາຍການມື້ນີ້</div>
              {dueToday.map((h) => {
                const log = logToday.get(h.id);
                const s = streak(h, done, now);
                const toggle = () => (log ? undo(h) : markDone(h));
                return (
                  <div
                    key={h.id}
                    className={`flex items-center gap-3 rounded-[14px] border bg-white px-3 py-2.5 ${
                      log ? "border-inc-soft" : "border-line"
                    }`}
                  >
                    <button
                      type="button"
                      disabled={busyId === h.id}
                      onClick={toggle}
                      aria-label={
                        log ? `ຍົກເລີກ ${h.title}` : `ຢືນຢັນວ່າເຮັດ ${h.title} ແລ້ວ`
                      }
                      aria-pressed={Boolean(log)}
                      className={`flex h-10 w-10 flex-none items-center justify-center rounded-full border-2 transition-colors ${
                        log
                          ? "border-ac bg-ac text-white"
                          : "border-line text-transparent hover:border-ac hover:text-ac/40"
                      }`}
                    >
                      <Icon d="M5 12l5 5 9-10" size={20} width={2.5} />
                    </button>
                    <button
                      type="button"
                      onClick={toggle}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div
                        className={`truncate text-[15px] font-semibold ${log ? "text-muted line-through" : ""}`}
                      >
                        {h.title}
                      </div>
                      <div className="truncate text-xs text-muted">
                        {log
                          ? `ສຳເລັດ ${timeOf(log.done_at)}`
                          : daysText(h.days)}
                        {h.remind_at && !log && ` · ເຕືອນ ${hhmm(h.remind_at)}`}
                        {s > 0 && ` · ຕິດຕໍ່ກັນ ${s} ມື້`}
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label={`ແກ້ໄຂ ${h.title}`}
                      onClick={() => setEdit(h)}
                      className="flex h-10 w-10 flex-none items-center justify-center rounded-xl text-muted hover:bg-soft hover:text-ink"
                    >
                      <Icon d={ICONS.edit} size={18} width={1.8} />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-line bg-white p-6 text-center text-sm text-muted">
              ມື້ນີ້ພັກ · ບໍ່ມີລາຍການທີ່ຕັ້ງໄວ້ສຳລັບມື້ນີ້
            </div>
          )}
        </>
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
