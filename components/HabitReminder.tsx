"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { useFeedback } from "@/components/feedback";
import { dayKey, hhmm, isDue, loadHabits } from "@/lib/habits";

/** Fired by the checklist page after any change so reminders/badges reload. */
export const HABITS_CHANGED = "mypay:habits-changed";
export function notifyHabitsChanged() {
  window.dispatchEvent(new Event(HABITS_CHANGED));
}

const sentKey = (uid: string, day: string) =>
  `mypay.habitReminded:${uid}:${day}`;

/**
 * Checklist reminders. A static site has no server to push messages, so this
 * works while the web app is open (any tab, also in the background): at the
 * chosen time it shows a system notification (if allowed) and an in-app toast,
 * once per item per day, only if the item is not done yet.
 */
export function HabitReminder() {
  const { session } = useAuth();
  const { toast } = useFeedback();
  const router = useRouter();
  const uid = session?.user.id ?? null;

  useEffect(() => {
    if (!uid) return;
    let data: Awaited<ReturnType<typeof loadHabits>> | null = null;
    let alive = true;

    const reload = () =>
      loadHabits(1).then(
        (d) => {
          if (alive) data = d;
        },
        () => {
          // table missing (habits.sql not run yet) or offline: stay quiet
        },
      );

    const check = () => {
      if (!data) return;
      const now = new Date();
      const today = dayKey(now);
      const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      let sent: string[] = [];
      try {
        sent = JSON.parse(localStorage.getItem(sentKey(uid, today)) ?? "[]");
        if (!Array.isArray(sent)) sent = [];
      } catch {
        sent = [];
      }
      const done = new Set(
        data.logs.filter((l) => l.day === today).map((l) => l.habit_id),
      );
      for (const h of data.habits) {
        if (
          !h.remind_at ||
          !isDue(h, now) ||
          done.has(h.id) ||
          sent.includes(h.id)
        )
          continue;
        if (time < hhmm(h.remind_at)) continue;
        sent.push(h.id);
        toast(`ຢ່າລືມ: ${h.title}`);
        if ("Notification" in window && Notification.permission === "granted") {
          try {
            const n = new Notification("ສິ່ງທີ່ຕ້ອງເຮັດມື້ນີ້", {
              body: h.title,
              tag: `habit-${h.id}-${today}`,
            });
            n.onclick = () => {
              window.focus();
              router.push("/habits");
              n.close();
            };
          } catch {
            // some mobile browsers only allow notifications from a service worker
          }
        }
      }
      localStorage.setItem(sentKey(uid, today), JSON.stringify(sent));
    };

    reload().then(check);
    const tick = setInterval(check, 20_000);
    const refresh = setInterval(() => reload().then(check), 5 * 60_000);
    const onChange = () => reload().then(check);
    window.addEventListener(HABITS_CHANGED, onChange);
    window.addEventListener("focus", onChange);
    return () => {
      alive = false;
      clearInterval(tick);
      clearInterval(refresh);
      window.removeEventListener(HABITS_CHANGED, onChange);
      window.removeEventListener("focus", onChange);
    };
  }, [uid, toast, router]);

  return null;
}
