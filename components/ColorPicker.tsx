"use client";

import { useMemo, useState } from "react";
import { Icon, ICONS } from "@/components/ui";

/* ---------- colour helpers ---------- */
function hslToHex(h: number, s: number, l: number): string {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const hex = (x: number) => Math.round(x * 255).toString(16).padStart(2, "0");
  return `#${hex(f(0))}${hex(f(8))}${hex(f(4))}`.toUpperCase();
}

function luminance(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contrast of white text on this colour (WCAG). Buttons use white text on the accent. */
export function contrastWithWhite(hex: string): number {
  return 1.05 / (luminance(hex) + 0.05);
}

/* Base colours ("ແມ່ສີ"): hue, saturation */
const BASES: { name: string; h: number; s: number }[] = [
  { name: "ແດງ", h: 0, s: 62 },
  { name: "ສົ້ມ", h: 22, s: 70 },
  { name: "ເຫຼືອງ", h: 42, s: 75 },
  { name: "ຂຽວ", h: 140, s: 40 },
  { name: "ຂຽວອົມຟ້າ", h: 178, s: 50 },
  { name: "ຟ້າ", h: 212, s: 45 },
  { name: "ຄາມ", h: 235, s: 45 },
  { name: "ມ່ວງ", h: 272, s: 40 },
  { name: "ບົວ", h: 330, s: 50 },
  { name: "ເທົາ", h: 30, s: 6 },
];

/** Tones from light to dark; only ones where white text stays readable (>= 4.5:1). */
function tonesFor(h: number, s: number): string[] {
  const out: string[] = [];
  for (const l of [56, 50, 45, 40, 35, 30, 25, 20]) {
    const hex = hslToHex(h, s, l);
    if (contrastWithWhite(hex) >= 4.5) out.push(hex);
  }
  return out.slice(0, 7);
}

export function ColorPicker({ value, onPick }: { value: string; onPick: (hex: string) => void }) {
  const [open, setOpen] = useState(false);
  const [base, setBase] = useState(5); // ຟ້າ
  const [custom, setCustom] = useState(value);
  const tones = useMemo(() => tonesFor(BASES[base].h, BASES[base].s), [base]);
  const customOk = contrastWithWhite(custom) >= 4.5;

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="color-panel"
        onClick={() => setOpen((v) => !v)}
        className="flex h-12 w-full items-center gap-3 rounded-xl border border-line bg-white px-3 text-left"
      >
        <span className="h-8 w-8 flex-none rounded-full shadow-[0_0_0_1px_#DDD8CE]" style={{ background: value }} />
        <span className="flex-1">
          <span className="block text-sm font-semibold">ປ່ຽນສີ</span>
          <span className="block text-xs text-muted">{value.toUpperCase()}</span>
        </span>
        <span className={`transition-transform ${open ? "rotate-90" : ""}`}>
          <Icon d={ICONS.next} size={18} width={2} />
        </span>
      </button>

      {open && (
        <div id="color-panel" className="mt-3 flex flex-col gap-3.5">
          <div>
            <div className="mb-2 text-[13px] font-semibold">1. ເລືອກແມ່ສີ</div>
            <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="ແມ່ສີ">
              {BASES.map((b, i) => (
                <button
                  key={b.name}
                  type="button"
                  role="radio"
                  aria-checked={base === i}
                  aria-label={b.name}
                  title={b.name}
                  onClick={() => setBase(i)}
                  className="h-11 w-11 rounded-full p-0"
                  style={{
                    background: hslToHex(b.h, b.s, 45),
                    boxShadow: base === i ? "0 0 0 3px #fff, 0 0 0 5px #2A2A2A" : "0 0 0 1px #DDD8CE",
                  }}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 text-[13px] font-semibold">2. ເລືອກໂທນ ({BASES[base].name})</div>
            <div className="flex overflow-hidden rounded-xl border border-line" role="radiogroup" aria-label="ໂທນສີ">
              {tones.map((hex) => {
                const on = hex.toLowerCase() === value.toLowerCase();
                return (
                  <button
                    key={hex}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={hex}
                    onClick={() => onPick(hex)}
                    className="flex h-12 flex-1 items-center justify-center p-0"
                    style={{ background: hex }}
                  >
                    {on && <Icon d="M5 12l5 5 9-10" size={18} stroke="#fff" width={3} />}
                  </button>
                );
              })}
            </div>
            <div className="mt-1.5 flex justify-between text-[11px] text-muted">
              <span>ອ່ອນ</span>
              <span>ເຂັ້ມ</span>
            </div>
          </div>

          <div>
            <div className="mb-2 text-[13px] font-semibold">ຫຼື ກຳນົດສີເອງ</div>
            <div className="flex items-center gap-2.5">
              <input
                type="color"
                aria-label="ເລືອກສີເອງ"
                value={custom}
                onChange={(e) => setCustom(e.target.value.toUpperCase())}
                className="h-11 w-14 cursor-pointer rounded-lg border border-line bg-white p-1"
              />
              <span className="font-mono text-sm">{custom.toUpperCase()}</span>
              <button
                type="button"
                disabled={!customOk}
                onClick={() => onPick(custom.toUpperCase())}
                className="ml-auto h-11 rounded-xl px-4 text-sm font-semibold text-white"
                style={{ background: custom }}
              >
                ໃຊ້ສີນີ້
              </button>
            </div>
            {!customOk && (
              <p className="mt-1.5 text-xs text-exp-deep">ສີອ່ອນເກີນໄປ ຕົວໜັງສືສີຂາວຈະອ່ານບໍ່ອອກ ກະລຸນາເລືອກສີເຂັ້ມຂຶ້ນ</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
