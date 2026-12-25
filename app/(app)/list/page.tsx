"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { TxSheet } from "@/components/TxSheet";
import {
  Chip,
  ErrorBox,
  Icon,
  ICONS,
  Loading,
  Pager,
  PageSize,
  TxRow,
} from "@/components/ui";
import {
  catName,
  cycleOf,
  cycleRange, 
  dateShort,
  money,
  monthStartDay,
  parseMoney,
  totals,
} from "@/lib/format";
import { fetchAll, safeTerm } from "@/lib/paging";
import { errCode, supabase } from "@/lib/supabase";
import { TX_SELECT, type Transaction } from "@/lib/types";

type Filter = "all" | "inc" | "exp" | "cash" | "transfer";
type Preset = "all" | "today" | "7d" | "month" | "custom";
/** Rows-per-page choices; the pick is remembered on this device */
const SIZES = [10, 20, 50] as const;
const SIZE_KEY = "mypay.pageSize";
function loadSize(): number {
  if (typeof window === "undefined") return SIZES[0];
  const v = Number(localStorage.getItem(SIZE_KEY));
  return (SIZES as readonly number[]).includes(v) ? v : SIZES[0]; // whitelist stored value
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** startDay: the user's month start day (ເດືອນນີ້ = current budget month) */
function presetRange(
  p: Preset,
  startDay: number,
): { from: string; to: string } {
  const now = new Date();
  if (p === "today") return { from: ymd(now), to: ymd(now) };
  if (p === "7d")
    return {
      from: ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6)),
      to: ymd(now),
    };
  const c = cycleOf(now, startDay);
  if (p === "month")
    return {
      from: ymd(cycleRange(c.y, c.m, startDay).start),
      to: ymd(now),
    };
  return { from: "", to: "" };
}

/** "2026-12-21" -> local midnight ISO; `endOf` = start of the next day */
function dayIso(s: string, endOf = false): string {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d + (endOf ? 1 : 0)).toISOString();
}

interface Filters {
  range: { from: string; to: string };
  f: Filter;
  orSearch: string | null;
}

/** Same filters for the page query and the totals query (all done by the database) */
function filtered(
  cols: string,
  { range, f, orSearch }: Filters,
  count?: "exact",
) {
  let qb = supabase
    .from("transactions")
    .select(cols, count ? { count } : undefined);
  if (range.from) qb = qb.gte("occurred_at", dayIso(range.from));
  if (range.to) qb = qb.lt("occurred_at", dayIso(range.to, true));
  if (f === "inc" || f === "exp") qb = qb.eq("type", f);
  if (f === "cash" || f === "transfer") qb = qb.eq("pay_method", f);
  if (orSearch) qb = qb.or(orSearch);
  return qb;
}

export default function ListPage() {
  const { categories, profile } = useAuth();
  const sd = monthStartDay(profile);
  const [q, setQ] = useState("");
  /** search text actually sent to the server (debounced) */
  const [term, setTerm] = useState("");
  const [f, setF] = useState<Filter>("all");
  const [preset, setPreset] = useState<Preset>("all");
  const [range, setRange] = useState({ from: "", to: "" });
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(loadSize);
  /** bump to refetch after edit/delete */
  const [tick, setTick] = useState(0);
  // ?open=<id> (from the overview page) opens that item for editing
  const [openId, setOpenId] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    const v = new URLSearchParams(window.location.search).get("open");
    return v && UUID.test(v) ? v : null;
  });
  const [err, setErr] = useState("");

  // Results are tagged with the filters they belong to, so a stale reply is never shown
  const filterKey = JSON.stringify([range, f, term, tick]);
  const pageKey = `${filterKey}|${page}|${size}`;
  const [res, setRes] = useState<{
    key: string;
    rows: Transaction[];
    total: number;
  } | null>(null);
  const [sumRes, setSumRes] = useState<{
    key: string;
    inc: number;
    exp: number;
  } | null>(null);
  const cur = res?.key === pageKey ? res : null;
  /** last known count: keeps the top bar (and its picker) steady while the next page loads */
  const info = cur ?? res;
  const sum = sumRes?.key === filterKey ? sumRes : null;

  // Debounce typing: search 300 ms after the user stops
  useEffect(() => {
    const t = setTimeout(() => setTerm(safeTerm(q)), 300);
    return () => clearTimeout(t);
  }, [q]);

  /** All filters are applied by the database, so paging, search and totals cover every row */
  const orSearch = useMemo(() => {
    if (!term) return null;
    const parts = [`note.ilike."*${term}*"`];
    const low = term.toLowerCase();
    const ids = categories
      .filter((c) => c.name.toLowerCase().includes(low))
      .map((c) => c.id);
    if (ids.length) parts.push(`category_id.in.(${ids.join(",")})`);
    const n = parseMoney(term);
    if (/^[\d.\s]+$/.test(term) && n > 0) parts.push(`amount.eq.${n}`);
    return parts.join(",");
  }, [term, categories]);

  useEffect(() => {
    // 1) one page of rows + the total count
    const from = (page - 1) * size;
    filtered(TX_SELECT, { range, f, orSearch }, "exact")
      .order("occurred_at", { ascending: false })
      .order("id")
      .range(from, from + size - 1)
      .then(({ data, error, count }) => {
        if (error) {
          console.error("load list failed", error);
          setErr(`ໂຫຼດຂໍ້ມູນບໍ່ສຳເລັດ ${errCode(error)}`);
          return setRes({ key: pageKey, rows: [], total: 0 });
        }
        setErr("");
        const total = count ?? 0;
        const rows = (data as unknown as Transaction[]) ?? [];
        // e.g. the last item of the last page was deleted: step back a page
        if (!rows.length && page > 1 && total > 0)
          return setPage(Math.ceil(total / size));
        setRes({ key: pageKey, rows, total });
      });
  }, [pageKey, page, size, range, f, orSearch]);

  useEffect(() => {
    // 2) totals for ALL matching rows (only type + amount, in batches of 1000)
    fetchAll<Pick<Transaction, "type" | "amount">>((a, b) =>
      filtered("id,type,amount", { range, f, orSearch })
        .order("id")
        .range(a, b),
    ).then(
      (all) => setSumRes({ key: filterKey, ...totals(all) }),
      (e) => console.error("load totals failed", e),
    );
  }, [filterKey, range, f, orSearch]);

  // Drop ?open= from the address bar so a refresh does not reopen it
  useEffect(() => {
    if (window.location.search.includes("open="))
      window.history.replaceState(null, "", "/list");
  }, []);

  function goPage(p: number) {
    setPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function pickSize(n: number) {
    setSize(n);
    setPage(1);
    localStorage.setItem(SIZE_KEY, String(n));
  }

  function pickFilter(k: Filter) {
    setF(k);
    setPage(1);
  }

  function pickPreset(p: Preset) {
    setPreset(p);
    if (p === "custom") return;
    setPage(1);
    setRange(presetRange(p, sd));
  }

  function pickDate(key: "from" | "to", v: string) {
    setPreset("custom");
    setPage(1);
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

  /** After edit/delete: reload the current page and totals, keep filters */
  const reload = () => setTick((t) => t + 1);

  const shown = cur?.rows ?? [];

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
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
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
          <Chip key={k} on={f === k} onClick={() => pickFilter(k)}>
            {l}
          </Chip>
        ))}
      </div>

      {info && info.total > 0 && (
        <div className="bg-panel flex flex-col gap-2 px-0.5 text-[13px] text-muted">
          {/* row 1: income + expense totals */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              ລາຍຮັບ <b className="text-ac">{sum ? money(sum.inc) : "…"}</b>
            </span>
            <span>
              ລາຍຈ່າຍ <b className="text-exp">{sum ? money(sum.exp) : "…"}</b>
            </span>
          </div>
          {/* row 2: count on the left, rows-per-page dropdown on the right */}
          <div className="flex min-h-9 items-center justify-between gap-3">
            <span>ທັງໝົດ {info.total} ລາຍການ</span>
            {info.total > SIZES[0] && (
              <PageSize size={size} sizes={SIZES} onSize={pickSize} />
            )}
          </div>
        </div>
      )}

      {err && <ErrorBox msg={err} />}
      {!cur ? (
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
                  <th className="px-1.5 py-2.5 text-right font-semibold">
                    ຈຳນວນ (₭)
                  </th>
                  <th className="px-3.5 py-2.5 text-center font-semibold">
                    ວິທີຈ່າຍ
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => setOpenId(t.id)}
                    className="cursor-pointer border-t border-soft hover:bg-[#EEF3F8]"
                  >
                    <td className="px-3.5 py-3 text-muted">
                      {dateShort(t.occurred_at)}
                    </td>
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
                    <td
                      className={`px-1.5 py-3 text-right font-bold ${t.type === "inc" ? "text-ac" : "text-exp"}`}
                    >
                      {t.type === "inc" ? "+ " : "- "}
                      {money(t.amount)}
                    </td>
                    <td className="px-3.5 py-3 text-center text-xs font-semibold text-muted">
                      {t.pay_method === "transfer" ? "ໂອນ" : "ເງິນສົດ"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {cur && (
        <Pager page={page} total={cur.total} size={size} onPage={goPage} />
      )}

      {openId && (
        <TxSheet
          id={openId}
          onClose={() => setOpenId(null)}
          onChanged={reload}
        />
      )}
    </div>
  );
}
