"use client";

import { useRouter } from "next/navigation";
import { HabitForm } from "@/components/HabitForm";
import { useHabits } from "@/components/useHabits";
import { Loading } from "@/components/ui";

/** Add a checklist item, then go back to today's list. */
export default function HabitsAddPage() {
  const router = useRouter();
  const { data } = useHabits(0);
  if (!data) return <Loading />;
  const nextSort = Math.max(0, ...data.habits.map((h) => h.sort)) + 1;

  return (
    <div className="flex flex-col gap-3.5 md:max-w-[560px]">
      <div className="bg-panel">
        <h1 className="text-[22px] font-bold md:text-2xl">ເພີ່ມສິ່ງທີ່ຕ້ອງເຮັດ</h1>
      </div>
      <div className="bg-panel">
        <HabitForm nextSort={nextSort} onDone={() => router.push("/habits")} />
      </div>
    </div>
  );
}
