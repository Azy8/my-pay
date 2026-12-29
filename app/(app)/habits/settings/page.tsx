"use client";

import { useState, useSyncExternalStore } from "react";
import { BackgroundSetting } from "@/components/BackgroundSetting";
import { useFeedback } from "@/components/feedback";
import { Icon, ICONS } from "@/components/ui";

type Perm = NotificationPermission | "unsupported";
const noSubscribe = () => () => {};
// read the permission only in the browser (the page is pre-rendered without it)
const readPerm = (): Perm =>
  "Notification" in window ? Notification.permission : "unsupported";

/** Checklist settings: notification permission (+ the shared background picture). */
export default function HabitsSettingsPage() {
  const { toast } = useFeedback();
  const initial = useSyncExternalStore<Perm>(
    noSubscribe,
    readPerm,
    () => "unsupported",
  );
  const [asked, setAsked] = useState<Perm | null>(null);
  const perm = asked ?? initial;

  async function ask() {
    if (!("Notification" in window)) return;
    const p = await Notification.requestPermission();
    setAsked(p);
    toast(
      p === "granted" ? "ເປີດການແຈ້ງເຕືອນແລ້ວ" : "ບໍ່ໄດ້ຮັບອະນຸຍາດແຈ້ງເຕືອນ",
      p === "granted" ? "ok" : "error",
    );
  }

  return (
    <div className="flex flex-col gap-3.5 md:max-w-[640px]">
      <div className="bg-panel">
        <h1 className="text-[22px] font-bold md:text-2xl">ຕັ້ງຄ່າ</h1>
      </div>

      <div className="rounded-2xl border border-line bg-white p-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-semibold">
              <Icon d={ICONS.bell} size={16} width={2} />
              ແຈ້ງເຕືອນ
            </div>
            <div className="mt-0.5 text-xs text-muted">
              {perm === "granted"
                ? "ເປີດແລ້ວ"
                : perm === "denied"
                  ? "ຖືກປິດໄວ້ ເປີດໄດ້ໃນການຕັ້ງຄ່າຂອງບຣາວເຊີ"
                  : perm === "unsupported"
                    ? "ບຣາວເຊີນີ້ບໍ່ຮອງຮັບ ຈະແຈ້ງໃນໜ້າເວັບແທນ"
                    : "ຍັງບໍ່ໄດ້ເປີດ"}
            </div>
          </div>
          {perm === "default" && (
            <button
              type="button"
              onClick={ask}
              className="h-10 flex-none rounded-xl border border-ac bg-white px-3.5 text-[13px] font-semibold text-ac hover:bg-ac/10"
            >
              ເປີດແຈ້ງເຕືອນ
            </button>
          )}
        </div>
        <div className="mt-2 text-xs text-muted">
          ແຈ້ງເຕືອນຈະດັງຕາມເວລາທີ່ຕັ້ງໄວ້ໃນແຕ່ລະລາຍການ ເມື່ອເປີດເວັບນີ້ຄ້າງໄວ້ (ຢູ່ແທັບອື່ນກໍໄດ້).
          ຖ້າປິດເວັບ ຈະແຈ້ງທັນທີເມື່ອເປີດຄັ້ງຕໍ່ໄປ
        </div>
      </div>

      <BackgroundSetting />
    </div>
  );
}
