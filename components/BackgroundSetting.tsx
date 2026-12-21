"use client";

import { useRef, useState } from "react";
import { useBackground } from "@/components/Background";
import { useFeedback } from "@/components/feedback";
import { Icon, ICONS } from "@/components/ui";
import { type EdgeMode, validateBackground } from "@/lib/background";

const EDGE_OPTS: { v: EdgeMode; label: string; swatch: string }[] = [
  { v: "soft", label: "ອ່ອນ", swatch: "#bfb29c" },
  { v: "dark", label: "ສີດຳ", swatch: "#1f1b16" },
  { v: "theme", label: "ສີທີມ", swatch: "var(--ac)" },
];

/** Settings card: pick / remove a background picture (kept on this device only). */
export function BackgroundSetting() {
  const { url, dim, setImage, clear, setDim, edge, setEdge } = useBackground();
  const { toast, confirm } = useFeedback();
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function pick(f: File | undefined) {
    if (fileRef.current) fileRef.current.value = "";
    if (!f) return;
    const v = validateBackground(f);
    if (v) return toast(v, "error");
    setBusy(true);
    try {
      await setImage(f);
      toast("ປ່ຽນພື້ນຫຼັງແລ້ວ");
    } catch (e) {
      console.error("background save failed", e);
      toast("ບັນທຶກຮູບບໍ່ສຳເລັດ", "error");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    const ok = await confirm({ title: "ລົບຮູບພື້ນຫຼັງ?", confirmText: "ລົບ", danger: true });
    if (!ok) return;
    await clear();
    toast("ລົບພື້ນຫຼັງແລ້ວ");
  }

  return (
    <div className="rounded-2xl border border-line bg-white p-3.5">
      <div className="text-sm font-bold">ພື້ນຫຼັງ</div>
      <div className="mt-0.5 text-xs text-muted">ຮູບຈະເກັບໄວ້ໃນເຄື່ອງນີ້ເທົ່ານັ້ນ (ບໍ່ອັບໂຫຼດຂຶ້ນເຊີບເວີ)</div>

      <div className="mt-3 flex gap-3">
        <div
          className="relative h-28 w-20 flex-none overflow-hidden rounded-xl border border-line bg-paper bg-cover bg-center"
          style={url ? { backgroundImage: `url("${url}")` } : undefined}
          role="img"
          aria-label={url ? "ຕົວຢ່າງພື້ນຫຼັງ" : "ບໍ່ມີພື້ນຫຼັງ"}
        >
          {url ? (
            <div className="absolute inset-0 bg-[#2b241c]" style={{ opacity: dim / 100 }} />
          ) : (
            <div className="flex h-full items-center justify-center text-[11px] text-muted">ບໍ່ມີ</div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <label
            className={`flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-ac px-3 text-sm font-semibold text-white ${
              busy ? "pointer-events-none opacity-60" : ""
            }`}
          >
            <Icon d={ICONS.camera} size={18} />
            {busy ? "ກຳລັງບັນທຶກ…" : url ? "ປ່ຽນຮູບ" : "ເລືອກຮູບ"}
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              className="sr-only"
              onChange={(e) => pick(e.target.files?.[0])}
            />
          </label>
          {url && (
            <button
              type="button"
              onClick={remove}
              className="h-11 rounded-xl border border-exp-line bg-white text-sm font-semibold text-exp"
            >
              ລົບພື້ນຫຼັງ
            </button>
          )}
        </div>
      </div>

      {url && (
        <div className="mt-3">
          <label htmlFor="bg-dim" className="flex justify-between text-[13px] font-semibold">
            <span>ຄວາມມືດຂອງພື້ນຫຼັງ</span>
            <span className="text-muted">{dim}%</span>
          </label>
          <input
            id="bg-dim"
            type="range"
            min={0}
            max={70}
            step={5}
            value={dim}
            onChange={(e) => setDim(Number(e.target.value))}
            className="mt-2 w-full accent-ac"
          />
          <div className="flex justify-between text-[11px] text-muted">
            <span>ສະຫວ່າງ</span>
            <span>ມືດ (ກອບເດັ່ນ ອ່ານງ່າຍ)</span>
          </div>

          <div className="mt-4 text-[13px] font-semibold" id="bg-edge-label">
            ສີຂອບແຕ່ລະກ່ອງ
          </div>
          <div role="radiogroup" aria-labelledby="bg-edge-label" className="mt-2 grid grid-cols-3 gap-2">
            {EDGE_OPTS.map((o) => {
              const on = edge === o.v;
              return (
                <button
                  key={o.v}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setEdge(o.v)}
                  className={`flex h-11 min-w-0 items-center justify-center gap-2 rounded-xl border-2 bg-white px-2 text-[13px] font-semibold ${
                    on ? "border-ac text-ac" : "border-line text-ink"
                  }`}
                >
                  <span className="h-4 w-4 flex-none rounded-full border-2" style={{ borderColor: o.swatch }} />
                  <span className="truncate">{o.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
