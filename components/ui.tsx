"use client";

import Link from "next/link";
import { catName, dateFull, money } from "@/lib/format";
import { pageList } from "@/lib/paging";
import type { Transaction } from "@/lib/types";

/** Stroke icons from the design (24x24 paths) */
export const ICONS = {
  home: "M4 11l8-7 8 7v9H4z",
  list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  plus: "M12 5v14M5 12h14",
  report: "M5 20V10M12 20V4M19 20v-7",
  settings: "M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M8 14v6",
  back: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  bell: "M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0",
  up: "M7 17L17 7M9 7h8v8",
  down: "M17 7L7 17M15 17H7V9",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4",
  camera:
    "M4 8h3l2-3h6l2 3h3v11H4zM12 9.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  close: "M6 6l12 12M18 6L6 18",
  expand: "M4 10V4h6M20 14v6h-6M4 4l7 7M20 20l-7-7",
  download: "M12 4v11M7 11l5 5 5-5M5 20h14",
  upload: "M4 14v5h16v-5M12 15V4M8 8l4-4 4 4",
  logout: "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10",
  wallet: "M4 7h16v12H4zM4 7l2-3h12l2 3M15 13h2",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  eyeOff:
    "M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  trash: "M5 7h14M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  edit: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4",
  checklist: "M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M11 6h9M11 12h9M11 18h9",
};

export function Icon({
  d,
  size = 20,
  stroke = "currentColor",
  width = 1.9,
}: {
  d: string;
  size?: number;
  stroke?: string;
  width?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={stroke}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

export function TxRow({
  t,
  href,
  onClick,
}: {
  t: Transaction;
  href?: string;
  onClick?: () => void;
}) {
  const inc = t.type === "inc";
  const body = (
    <>
      <div
        className={`flex h-10 w-10 flex-none items-center justify-center rounded-xl ${
          inc ? "bg-inc-soft text-ac" : "bg-exp-soft text-exp"
        }`}
      >
        <Icon d={inc ? ICONS.down : ICONS.up} width={2} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold">
          {t.note || catName(t)}
        </div>
        {/* One line: date never breaks, category is cut with … if space runs out */}
        <div className="flex min-w-0 text-xs text-muted">
          <span className="flex-none whitespace-nowrap">
            {dateFull(t.occurred_at)}
          </span>
          {t.note && (
            <span className="min-w-0 truncate">&nbsp;· {catName(t)}</span>
          )}
        </div>
      </div>
      <div className="flex-none text-right">
        <div
          className={`whitespace-nowrap text-sm font-bold ${inc ? "text-ac" : "text-exp"}`}
        >
          {inc ? "+ " : "- "}
          {money(t.amount)}
        </div>
        <div className="mt-0.5 text-[11px] text-muted">
          {t.pay_method === "transfer" ? "ໂອນ" : "ເງິນສົດ"}
        </div>
      </div>
    </>
  );
  const cls =
    "flex min-h-11 items-center gap-3 rounded-[14px] border border-line bg-white px-3 py-2.5";
  if (onClick)
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${cls} w-full text-left hover:border-ac/50`}
      >
        {body}
      </button>
    );
  return href ? (
    <Link href={href} className={`${cls} hover:border-ac/50`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  size = "md",
}: {
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
  size?: "sm" | "md";
}) {
  return (
    <div className="seg flex rounded-xl bg-soft p-1" role="group">
      {options.map(([k, label]) => (
        <button
          key={k}
          type="button"
          aria-pressed={value === k}
          onClick={() => onChange(k)}
          className={`min-w-0 flex-1 whitespace-nowrap rounded-[9px] px-1 font-semibold ${size === "sm" ? "h-9 text-[13px]" : "h-10 text-sm"} ${
            value === k ? "bg-white text-ink shadow-sm" : "text-muted"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function Chip({
  on,
  children,
  onClick,
}: {
  on: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`h-11 flex-none rounded-full border px-4 text-sm font-semibold ${
        on ? "border-ink bg-ink text-white" : "border-line bg-white text-ink"
      }`}
    >
      {children}
    </button>
  );
}

export function CatBars({
  cats,
  tone = "exp",
}: {
  cats: { name: string; amount: number; pct: number }[];
  /** exp = orange bars, inc = theme-colour bars */
  tone?: "exp" | "inc";
}) {
  if (!cats.length)
    return (
      <div className="py-3 text-sm text-muted">
        {tone === "inc" ? "ຍັງບໍ່ມີລາຍຮັບ" : "ຍັງບໍ່ມີລາຍຈ່າຍ"}
      </div>
    );
  return (
    <div className="flex flex-col gap-2.5">
      {cats.map((c) => (
        <div key={c.name}>
          <div className="mb-1 flex justify-between text-[13px]">
            <span className="font-semibold">{c.name}</span>
            <span className="text-muted">
              {money(c.amount)} · {c.pct}%
            </span>
          </div>
          <div className="h-2 rounded bg-soft">
            <div
              className={`h-2 rounded ${tone === "inc" ? "bg-ac" : "bg-bar"}`}
              style={{ width: `${c.pct}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TopBar({
  title,
  backHref,
}: {
  title: string;
  backHref: string;
}) {
  return (
    <div className="bg-panel flex h-[52px] items-center justify-between pt-1 md:hidden">
      <Link
        href={backHref}
        aria-label="ກັບຄືນ"
        className="-ml-3 flex h-11 w-11 items-center justify-center"
      >
        <Icon d={ICONS.back} size={22} width={2} />
      </Link>
      <div className="text-[17px] font-bold">{title}</div>
      <div className="w-11" />
    </div>
  );
}

export function Loading() {
  return (
    <div className="bg-panel py-10 text-center text-sm text-muted">
      ກຳລັງໂຫຼດ…
    </div>
  );
}

export function ErrorBox({ msg }: { msg: string }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-exp-line bg-exp-soft px-3 py-2 text-sm text-exp-deep"
    >
      {msg}
    </div>
  );
}

/** Rows-per-page picker: ຕໍ່ໜ້າ [10] [20] [50] */
export function PageSize({
  size,
  sizes,
  onSize,
}: {
  size: number;
  sizes: readonly number[];
  onSize: (n: number) => void;
}) {
  return (
    <span className="relative flex-none">
      <select
        aria-label="ຈຳນວນລາຍການຕໍ່ໜ້າ"
        value={size}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (sizes.includes(n)) onSize(n); // only accept the offered sizes
        }}
        className="h-9 cursor-pointer appearance-none rounded-xl border border-line bg-white py-0 pr-8 pl-3 text-[13px] font-semibold text-ink transition-colors hover:border-ink hover:bg-soft focus-visible:border-ac"
      >
        {sizes.map((n) => (
          <option key={n} value={n}>
            {n} ລາຍການ
          </option>
        ))}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-muted"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </span>
  );
}

/** Numbered pages: ‹ 1 … 4 5 6 … 12 › plus "showing 21–40 of 235". */
export function Pager({
  page,
  total,
  size,
  onPage,
}: {
  page: number;
  total: number;
  size: number;
  onPage: (p: number) => void;
}) {
  const last = Math.max(1, Math.ceil(total / size));
  if (last <= 1) return null;
  const first = (page - 1) * size + 1;
  const end = Math.min(total, page * size);
  const btn =
    "flex h-10 min-w-10 cursor-pointer items-center justify-center rounded-xl px-2 text-sm font-semibold transition-colors";
  // hover only on buttons that can be pressed (not the current page, not disabled arrows)
  const idle =
    "border border-line bg-white text-ink hover:border-ac hover:bg-ac/10 hover:text-ac";
  const arrow = `${btn} ${idle} disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line disabled:hover:bg-white disabled:hover:text-ink`;
  return (
    <nav aria-label="ໜ້າ" className="bg-panel flex flex-col items-center gap-2">
      <div className="text-[13px] text-muted">
        ສະແດງ {first}–{end} ຈາກ {total} ລາຍການ
      </div>
      <div className="flex flex-wrap items-center justify-center gap-1">
        <button
          type="button"
          aria-label="ໜ້າກ່ອນ"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
          className={arrow}
        >
          ‹
        </button>
        {pageList(page, last).map((n, i) =>
          n === null ? (
            <span
              key={`gap${i}`}
              className="px-1 text-muted"
              aria-hidden="true"
            >
              …
            </span>
          ) : (
            <button
              key={n}
              type="button"
              aria-current={n === page ? "page" : undefined}
              onClick={() => onPage(n)}
              className={`${btn} ${n === page ? "cursor-default bg-ac text-white" : idle}`}
            >
              {n}
            </button>
          ),
        )}
        <button
          type="button"
          aria-label="ໜ້າຕໍ່ໄປ"
          disabled={page >= last}
          onClick={() => onPage(page + 1)}
          className={arrow}
        >
          ›
        </button>
      </div>
    </nav>
  );
}
