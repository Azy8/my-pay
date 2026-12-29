"use client";

import { useState } from "react";
import { useFeedback } from "@/components/feedback";
import { notifyHabitsChanged } from "@/components/HabitReminder";
import { ErrorBox } from "@/components/ui";
import { EVERY_DAY, type Habit, hhmm, WEEKDAYS } from "@/lib/habits";
import { errCode, supabase } from "@/lib/supabase";

/** Add / edit / delete one checklist item. Used by the add page and the edit sheet. */
export function HabitForm({
  habit,
  nextSort = 0,
  onDone,
}: {
  /** present = edit mode */
  habit?: Habit;
  nextSort?: number;
  /** called after a successful save or delete */
  onDone: () => void;
}) {
  const { toast, confirm } = useFeedback();
  const [title, setTitle] = useState(habit?.title ?? "");
  const [days, setDays] = useState(habit?.days ?? EVERY_DAY);
  const [remind, setRemind] = useState(hhmm(habit?.remind_at ?? null));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [titleErr, setTitleErr] = useState("");

  function toggleDay(bit: number) {
    const next = days ^ bit;
    if (next) setDays(next); // keep at least one day
  }

  async function save() {
    setErr("");
    const t = title.trim().slice(0, 60);
    if (!t) {
      setTitleErr("ກະລຸນາໃສ່ຊື່ລາຍການ");
      return;
    }
    // only "HH:MM" from the time input is accepted
    const r = /^\d{2}:\d{2}$/.test(remind) ? remind : null;
    const row = { title: t, days: days & EVERY_DAY || EVERY_DAY, remind_at: r };
    setBusy(true);
    const { error } = habit
      ? await supabase.from("habits").update(row).eq("id", habit.id)
      : await supabase.from("habits").insert({ ...row, sort: nextSort });
    setBusy(false);
    if (error) {
      console.error("save habit failed", error);
      setErr(`ບັນທຶກບໍ່ສຳເລັດ ${errCode(error)}`);
      return;
    }
    toast(habit ? "ແກ້ໄຂລາຍການແລ້ວ" : "ເພີ່ມລາຍການແລ້ວ");
    notifyHabitsChanged();
    onDone();
  }

  async function del() {
    if (!habit) return;
    const ok = await confirm({
      title: "ລົບລາຍການນີ້?",
      message: `"${habit.title}" ແລະ ປະຫວັດການເຮັດທັງໝົດຈະຖືກລົບ`,
      confirmText: "ລົບ",
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    const { error } = await supabase.from("habits").delete().eq("id", habit.id);
    setBusy(false);
    if (error) {
      console.error("delete habit failed", error);
      setErr(`ລົບບໍ່ສຳເລັດ ${errCode(error)}`);
      return;
    }
    toast("ລົບລາຍການແລ້ວ");
    notifyHabitsChanged();
    onDone();
  }

  const every = days === EVERY_DAY;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <label htmlFor="habit-name" className="text-[13px] font-semibold">
          ຊື່ລາຍການ
        </label>
        <input
          id="habit-name"
          maxLength={60}
          value={title}
          placeholder="ເຊັ່ນ ອອກກຳລັງກາຍ, ຮຽນພາສາອັງກິດ"
          aria-invalid={Boolean(titleErr)}
          aria-describedby={titleErr ? "habit-name-err" : undefined}
          onChange={(e) => {
            setTitle(e.target.value);
            if (titleErr) setTitleErr("");
          }}
          className={`mt-1.5 h-[46px] w-full rounded-xl border bg-white px-3 text-sm placeholder:text-[#8A8A84] ${
            titleErr ? "field-err border-exp" : "border-line"
          }`}
        />
        {titleErr && (
          <p
            id="habit-name-err"
            role="alert"
            className="mt-1.5 px-1 text-[13px] font-semibold text-exp-deep"
          >
            {titleErr}
          </p>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-semibold">ເຮັດມື້ໃດແດ່</span>
          <button
            type="button"
            aria-pressed={every}
            onClick={() => setDays(EVERY_DAY)}
            className={`h-8 rounded-full px-3 text-[13px] font-semibold transition-colors ${
              every
                ? "bg-ac text-white"
                : "border border-line bg-white text-ink hover:border-ink"
            }`}
          >
            ທຸກມື້
          </button>
        </div>
        <div
          role="group"
          aria-label="ເລືອກມື້"
          className="mt-2 grid grid-cols-7 gap-1.5"
        >
          {WEEKDAYS.map((w) => {
            const on = Boolean(days & w.bit);
            return (
              <button
                key={w.bit}
                type="button"
                aria-pressed={on}
                aria-label={w.long}
                onClick={() => toggleDay(w.bit)}
                className={`h-11 min-w-0 rounded-xl text-[13px] font-semibold transition-colors ${
                  on
                    ? "bg-ink text-white"
                    : "border border-line bg-white text-ink hover:border-ink"
                }`}
              >
                {w.short}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label htmlFor="habit-remind" className="text-[13px] font-semibold">
          ເວລາແຈ້ງເຕືອນ (ບໍ່ໃສ່ກໍໄດ້)
        </label>
        <div className="mt-1.5 flex gap-2">
          <input
            id="habit-remind"
            type="time"
            value={remind}
            onChange={(e) => setRemind(e.target.value)}
            className="block h-[46px] min-w-0 flex-1 appearance-none rounded-xl border border-line bg-white px-3 text-left text-sm"
          />
          {remind && (
            <button
              type="button"
              onClick={() => setRemind("")}
              className="h-[46px] flex-none rounded-xl border border-line bg-white px-3 text-[13px] font-semibold hover:border-ink"
            >
              ບໍ່ເຕືອນ
            </button>
          )}
        </div>
      </div>

      {err && <ErrorBox msg={err} />}

      <div className="flex gap-2.5">
        <button
          type="button"
          disabled={busy}
          onClick={save}
          className="h-[52px] flex-1 rounded-xl bg-ac text-base font-semibold text-white disabled:opacity-60"
        >
          {busy ? "ກຳລັງບັນທຶກ…" : habit ? "ບັນທຶກການແກ້ໄຂ" : "ເພີ່ມລາຍການ"}
        </button>
        {habit && (
          <button
            type="button"
            disabled={busy}
            onClick={del}
            className="h-[52px] w-24 rounded-xl border border-exp-line bg-white text-[15px] font-semibold text-exp"
          >
            ລົບ
          </button>
        )}
      </div>
    </div>
  );
}
