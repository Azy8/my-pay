"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { TxSheet } from "@/components/TxSheet";
import { Chip, ErrorBox, Icon, ICONS, Loading, TxRow } from "@/components/ui";
import { catName, dateShort, money, totals } from "@/lib/format";
import { errCode, supabase } from "@/lib/supabase";
import { TX_SELECT, type Transaction } from "@/lib/types";

type Filter = "all" | "inc" | "exp" | "cash" | "transfer";
type Preset = "all" | "today" | "7d" | "month" | "custom";
const PAGE = 200;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function presetRange(p: Preset): { from: string; to: string } {
  const now = new Date();
  if (p === "today") return { from: ymd(now), to: ymd(now) };
  if (p === "7d") return { from: ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6)), to: ymd(now) };
  if (p === "month") return { from: ymd(new Date(now.getFullYear(), now.getMonth(), 1)), to: ymd(now) };
  return { from: "", to: "" };
}

/** "2026-12-21" -> local midnight ISO; `endOf` = start of the next day */
function dayIso(s: string, endOf = false): string {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d + (endOf ? 1 : 0)).toISOString();
}

export default function ListPage() {
  const [rows, setRows] = useState<Transaction[] | null>(null);
  const [more, setMore] = useState(false);
  const [q, setQ] = useState("");
  const [f, setF] = useState<Filter>("all");
  const [preset, setPreset] = useState<Preset>("all");
  const [range, setRange] = useState({ from: "", to: "" });
  // ?open=<id> (from the overview page) opens that item for editing
  const [openId, setOpenId] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    const v = new URLSearchParams(window.location.search).get("open");
    return v && UUID.test(v) ? v : null;
  });
  const [err, setErr] = useState("");

  /** Fetch `count` rows starting at `offset` within the selected dates. */
  const fetchRows = useCallback(
    (offset: number, count: number, replace: boolean) => {
      let query = supabase.from("transactions").select(TX_SELECT);
      if (range.from) query = query.gte("occurred_at", dayIso(range.from));
      if (range.to) query = query.lt("occurred_at", dayIso(range.to, true));
      query
        .order("occurred_at", { ascending: false })
        .range(offset, offset + count - 1)
        .then(({ data, error }) => {
          if (error) {
            console.error("load list failed", error);
            return setErr(`ໂຫຼດຂໍ້ມູນບໍ່ສຳເລັດ ${errCode(error)}`);
          }
          setErr("");
          const list = (data as unknown as Transaction[]) ?? [];
          setRows((prev) => (replace ? list : [...(prev ?? []), ...list]));
          setMore(list.length === count);
        });
    },
    [range],
  );

  useEffect(() => fetchRows(0, PAGE, true), [fetchRows]);

  // Drop ?open= from the address bar so a refresh does not reopen it
  useEffect(() => {
    if (window.location.search.includes("open=")) window.history.replaceState(null, "", "/list");
  }, []);

  function pickPreset(p: Preset) {
    setPreset(p);
    if (p === "custom") return;
    setRows(null);
    setRange(presetRange(p));
  }

  function pickDate(key: "from" | "to", v: string) {
    setPreset("custom");
    setRows(null);
    setRange((r) => {
      const next = { ...r, [key]: v };
      // keep from <= to
      if (next.from && next.to && next.from > next.to) {
        if (key === "from") next.to = v;
        else next.from = v;
      }
      return next;
    });
  }

  /** After edit/delete: reload what is on screen, keep filters and scroll */
  const reload = () => fetchRows(0, Math.max(PAGE, rows?.length ?? 0), true);

  const shown = useMemo(() => {
    if (!rows) return [];
    const term = q.trim().toLowerCase();
    return rows.filter((t) => {
      if (f === "inc" && t.type !== "inc") return false;
      if (f === "exp" && t.type !== "exp") return false;
      if (f === "cash" && t.pay_method !== "cash") return false;
      if (f === "transfer" && t.pay_method !== "transfer") return false;
      if (!term) return true;
      return (
        t.note.toLowerCase().includes(term) ||
        catName(t).toLowerCase().includes(term) ||
        money(t.amount).includes(term)
      );
    });
  }, [rows, q, f]);
  const sum = useMemo(() => totals(shown), [shown]);

  const chips: [Filter, string][] = [
    ["all", "ທັງໝົດ"],
    ["inc", "ລາຍຮັບ"],
    ["exp", "ລາຍຈ່າຍ"],
    ["cash", "ເງິນສົດ"],
    ["transfer", "ໂອນ"],
  ];
  const presets: [Preset, string][] = [
    ["all", "ທຸກມື້"],
    ["today", "ມື້ນີ້"],
    ["7d", "7 ມື້"],
    ["month", "ເດືອນນີ້"],
    ["custom", "ເລືອກວັນທີ"],
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="bg-panel flex items-center justify-between">
        <h1 className="text-[22px] font-bold md:text-2xl">ລາຍການທັງໝົດ</h1>
        <Link
          href="/add"
          className="hidden h-11 items-center rounded-xl bg-ac px-5 text-sm font-semibold text-white md:flex"
        >
          + ເພີ່ມລາຍການ
        </Link>
      </div>

      <div className="flex h-[46px] items-center gap-2 rounded-xl border border-line bg-white px-3 text-muted">
        <Icon d={ICONS.search} size={18} width={2} />
        <input
          aria-label="ຄົ້ນຫາ"
          placeholder="ຄົ້ນຫາລາຍການ"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none"
        />
      </div>

      {/* Date filter */}
      <div className="rounded-2xl border border-line bg-white p-3">
        <div className="flex items-center gap-1.5 text-[13px] font-semibold">
          <Icon d={ICONS.calendar} size={16} width={2} />
          ວັນທີ
        </div>
        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-0.5">
          {presets.map(([k, l]) => (
            <button
              key={k}
              type="button"
              aria-pressed={preset === k}
              onClick={() => pickPreset(k)}
              className={`h-9 flex-none rounded-full px-3.5 text-[13px] font-semibold ${
                preset === k ? "bg-ac text-white" : "bg-soft text-ink"
              }`}
            >
              {l}
            </button>
          ))}
        </div>
        {preset === "custom" && (
          <div className="mt-2.5 flex flex-col gap-2 min-[400px]:flex-row min-[400px]:items-end">
            <div className="min-w-0 flex-1">
              <label htmlFor="from" className="text-xs text-muted">
                ແຕ່ວັນທີ
              </label>
              <input
                id="from"
                type="date"
                value={range.from}
                onChange={(e) => pickDate("from", e.target.value)}
                className="mt-1 block h-11 w-full min-w-0 appearance-none rounded-xl border border-line bg-white px-2 text-left text-sm"
              />
            </div>
            <div className="min-w-0 flex-1">
              <label htmlFor="to" className="text-xs text-muted">
                ຫາວັນທີ
              </label>
              <input
                id="to"
                type="date"
                value={range.to}
                onChange={(e) => pickDate("to", e.target.value)}
                className="mt-1 block h-11 w-full min-w-0 appearance-none rounded-xl border border-line bg-white px-2 text-left text-sm"
              />
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-0.5">
        {chips.map(([k, l]) => (
          <Chip key={k} on={f === k} onClick={() => setF(k)}>
            {l}
          </Chip>
        ))}
      </div>

      {rows && shown.length > 0 && (
        <div className="bg-panel flex flex-wrap gap-x-4 gap-y-1 px-0.5 text-[13px] text-muted">
          <span>{shown.length} ລາຍການ</span>
          <span>
            ລາຍຮັບ <b className="text-ac">{money(sum.inc)}</b>
          </span>
          <span>
            ລາຍຈ່າຍ <b className="text-exp">{money(sum.exp)}</b>
          </span>
        </div>
      )}

      {err && <ErrorBox msg={err} />}
      {!rows ? (
        <Loading />
      ) : !shown.length ? (
        <div className="rounded-[14px] border border-dashed border-line bg-white p-8 text-center text-sm text-muted">
          ບໍ່ພົບລາຍການ
        </div>
      ) : (
        <>
          {/* Phone + tablet: cards, date shown inside each row */}
          <div className="flex flex-col gap-2 lg:hidden">
            {shown.map((t) => (
              <TxRow key={t.id} t={t} onClick={() => setOpenId(t.id)} />
            ))}
          </div>

          {/* Desktop (>= 1024px): table */}
          <div className="hidden overflow-x-auto rounded-[14px] border border-line bg-white lg:block">
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr className="text-left text-xs text-muted">
                  <th className="px-3.5 py-2.5 font-semibold">ວັນທີ</th>
                  <th className="px-1.5 py-2.5 font-semibold">ລາຍການ</th>
                  <th className="px-1.5 py-2.5 font-semibold">ໝວດ</th>
                  <th className="px-1.5 py-2.5 text-right font-semibold">ຈຳນວນ (₭)</th>
                  <th className="px-3.5 py-2.5 text-center font-semibold">ວິທີຈ່າຍ</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => setOpenId(t.id)}
                    className="cursor-pointer border-t border-soft hover:bg-[#EEF3F8]"
                  >
                    <td className="px-3.5 py-3 text-muted">{dateShort(t.occurred_at)}</td>
                    <td className="px-1.5 py-3 font-semibold">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenId(t.id);
                        }}
                        className="text-left"
                      >
                        {t.note || catName(t)}
                      </button>
                    </td>
                    <td className="px-1.5 py-3 text-muted">{catName(t)}</td>
                    <td className={`px-1.5 py-3 text-right font-bold ${t.type === "inc" ? "text-ac" : "text-exp"}`}>
                      {t.type === "inc" ? "+ " : "- "}
                      {money(t.amount)}
                    </td>
                    <td
                      className="px-3.5 py-3 text-center text-xs font-semibold text-muted">
                      {t.pay_method === "transfer" ? "ໂອນ" : "ເງິນສົດ"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {more && rows && (
        <button
          type="button"
          onClick={() => fetchRows(rows.length, PAGE, false)}
          className="h-11 rounded-xl border border-line bg-white text-sm font-semibold"
        >
          ໂຫຼດເພີ່ມ
        </button>
      )}

      {openId && <TxSheet id={openId} onClose={() => setOpenId(null)} onChanged={reload} />}
    </div>
  );
}
