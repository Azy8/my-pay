"use client";

import { useEffect, useRef } from "react";
import { HabitForm } from "@/components/HabitForm";
import { Icon, ICONS } from "@/components/ui";
import type { Habit } from "@/lib/habits";

/** Edit one checklist item in a modal sheet. */
export function HabitSheet({
  habit,
  onClose,
  onChanged,
}: {
  habit: Habit;
  onClose: () => void;
  onChanged: () => void;
}) {
  const dlg = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dlg.current;
    if (d && !d.open) d.showModal();
  }, []);

  function close() {
    dlg.current?.close();
    onClose();
  }

  return (
    <dialog
      ref={dlg}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => e.target === dlg.current && close()} // click on the backdrop
      aria-labelledby="habit-title"
      className="sheet-in mt-auto mb-0 max-h-[92dvh] w-full max-w-full overflow-y-auto rounded-t-2xl border-0 bg-paper p-0 text-ink backdrop:bg-black/45 md:m-auto md:max-w-[480px] md:rounded-2xl"
    >
      <div className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-line bg-paper px-3">
        <div className="w-11" />
        <h2 id="habit-title" className="text-[17px] font-bold">
          ແກ້ໄຂລາຍການ
        </h2>
        <button
          type="button"
          aria-label="ປິດ"
          onClick={close}
          className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-soft"
        >
          <Icon d={ICONS.close} size={20} width={2} />
        </button>
      </div>
      <div className="px-5 pt-4 pb-5">
        <HabitForm
          habit={habit}
          onDone={() => {
            onChanged();
            close();
          }}
        />
      </div>
    </dialog>
  );
}
