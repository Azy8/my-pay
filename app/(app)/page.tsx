"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { TxSheet } from "@/components/TxSheet";
import {
  CatBars,
  ErrorBox,
  Icon,
  ICONS,
  Loading,
  Segmented,
  TxRow,
} from "@/components/ui";
import {
  cycleLabel,
  cycleOf,
  cycleRange,
  money,
  monthStartDay,
  startOfDay,
  sumByCategory,
  totals,
} from "@/lib/format";
import { fetchAll } from "@/lib/paging";
import { errCode, supabase } from "@/lib/supabase";
import { TX_SELECT, type Transaction } from "@/lib/types";

type Range = "day" | "week" | "month";
const RANGE_LABEL: Record<Range, string> = {
  day: "ມື້ນີ້",
  week: "ອາທິດນີ້",
  month: "ເດືອນນີ້",
};

function rangeStart(r: Range, startDay: number): Date {
  const today = startOfDay();
  if (r === "day") return today;
  if (r === "week") {
    const dow = (today.getDay() + 6) % 7; // Monday = 0
    return new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - dow,
    );
  }
  const { y, m } = cycleOf(today, startDay);
  return cycleRange(y, m, startDay).start;
}

export default function OverviewPage() {
  const { profile } = useAuth();
  const sd = monthStartDay(profile);
  const cycle = cycleOf(startOfDay(), sd);
  const [range, setRange] = useState<Range>("month");
  const [txs, setTxs] = useState<Transaction[] | null>(null);
  const [recent, setRecent] = useState<Transaction[]>([]);
  const [err, setErr] = useState("");
  const [showAlerts, setShowAlerts] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    const from = new Date(
      Math.min(
        rangeStart("week", sd).getTime(),
        rangeStart("month", sd).getTime(),
      ),
    );
    Promise.all([
      // every row of this week/month, in batches (the server caps one reply at 1000 rows)
      fetchAll<Transaction>((a, b) =>
        supabase
          .from("transactions")
          .select(TX_SELECT)
          .gte("occurred_at", from.toISOString())
          .order("occurred_at")
          .order("id")
          .range(a, b),
      ),
      supabase
        .from("transactions")
        .select(TX_SELECT)
        .order("occurred_at", { ascending: false })
        .limit(3),
    ]).then(
      ([all, b]) => {
        if (b.error) {
          console.error("load overview failed", b.error);
          setErr(`ໂຫຼດຂໍ້ມູນບໍ່ສຳເລັດ ${errCode(b.error)}`);
        }
        setTxs(all);
        setRecent((b.data as unknown as Transaction[]) ?? []);
      },
      (e) => {
        console.error("load overview failed", e);
        setErr(`ໂຫຼດຂໍ້ມູນບໍ່ສຳເລັດ ${errCode(e)}`);
      },
    );
  }, [sd]);

  // plain calculation: the React Compiler memoizes it for us
  const view = (() => {
    if (!txs) return null;
    const inRange = (r: Range) =>
      txs.filter((t) => new Date(t.occurred_at) >= rangeStart(r, sd));
    const month = totals(inRange("month"));
    const sel = inRange(range);
    return {
      month,
      exp: totals(sel).exp,
      cats: sumByCategory(sel),
      incCats: sumByCategory(sel, "inc"),
    };
  })();

  if (!view) return err ? <ErrorBox msg={err} /> : <Loading />;

  const alerts: string[] = [];
  if (profile?.budget_alert && profile.monthly_budget > 0) {
    const pct = Math.round((view.month.exp / profile.monthly_budget) * 100);
    if (pct >= 100)
      alerts.push(
        `ໃຊ້ເກີນງົບແລ້ວ (${pct}% ຂອງ ${money(profile.monthly_budget)} ₭)`,
      );
    else if (pct >= 80) alerts.push(`ໃຊ້ໄປ ${pct}% ຂອງງົບເດືອນນີ້ແລ້ວ`);
  }

  return (
    <div className="flex flex-col gap-3.5">
      <div className="bg-panel flex items-center justify-between">
        <div>
          <div className="text-[13px] text-muted">ສະບາຍດີ</div>
          <div className="text-[19px] font-bold">
            {profile?.display_name || profile?.phone || "…"}
          </div>
        </div>
        <div className="relative">
          <button
            type="button"
            aria-label="ແຈ້ງເຕືອນ"
            aria-expanded={showAlerts}
            onClick={() => setShowAlerts((v) => !v)}
            className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-white"
          >
            <Icon d={ICONS.bell} size={20} width={1.8} />
            {alerts.length > 0 && (
              <span
                className="absolute top-2 right-2 h-2.5 w-2.5 rounded-full bg-exp"
                aria-hidden="true"
              />
            )}
          </button>
          {showAlerts && (
            <div className="absolute right-0 z-10 mt-2 w-72 rounded-xl border border-line bg-white p-3 text-sm shadow-lg">
              {alerts.length ? (
                <ul className="flex flex-col gap-2">
                  {alerts.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              ) : (
                <div className="text-muted">ບໍ່ມີແຈ້ງເຕືອນ</div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-3.5 lg:grid-cols-2">
        <div className="flex flex-col gap-3.5">
          <div className="rounded-2xl bg-ac px-[18px] pt-[18px] pb-4 text-white">
            <div className="text-[13px] opacity-90">
              ໃຊ້ຈ່າຍໄປ · {RANGE_LABEL[range]}
              {range === "month" && sd !== 1 && (
                <> ({cycleLabel(cycle.y, cycle.m, sd)})</>
              )}
            </div>
            <div className="mt-1 text-[30px] font-bold tracking-tight">
              {money(view.exp)} ₭
            </div>
            <div className="mt-3.5 flex gap-2.5">
              <div className="min-w-0 flex-1 rounded-xl bg-white/15 px-3 py-2.5">
                <div className="text-xs">ລາຍຮັບເດືອນນີ້</div>
                <div className="mt-0.5 text-base font-semibold">
                  {money(view.month.inc)}
                </div>
              </div>
              <div className="min-w-0 flex-1 rounded-xl bg-white/15 px-3 py-2.5">
                <div className="text-xs">ເຫຼືອເດືອນນີ້</div>
                <div className="mt-0.5 text-base font-semibold">
                  {view.month.left < 0 ? "-" : ""}
                  {money(Math.abs(view.month.left))}
                </div>
              </div>
            </div>
          </div>

          <Segmented
            value={range}
            onChange={setRange}
            options={[
              ["day", "ມື້ນີ້"],
              ["week", "ອາທິດ"],
              ["month", "ເດືອນ"],
            ]}
          />

          <div className="rounded-2xl border border-line bg-white px-3.5 pt-3.5 pb-2.5">
            <div className="mb-2.5 text-sm font-bold">ເງິນຫາຍໄປກັບຫຍັງ</div>
            <CatBars cats={view.cats.slice(0, 5)} />
          </div>

          <div className="rounded-2xl border border-line bg-white px-3.5 pt-3.5 pb-2.5">
            <div className="mb-2.5 text-sm font-bold">ເງິນໄດ້ມາຈາກຫຍັງ</div>
            <CatBars cats={view.incCats.slice(0, 5)} tone="inc" />
          </div>
        </div>

        <div className="bg-panel flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="text-[15px] font-bold">ລາຍການຫຼ້າສຸດ</div>
            <Link
              href="/list"
              className="py-2.5 text-[13px] font-semibold text-ac"
            >
              ເບິ່ງທັງໝົດ
            </Link>
          </div>
          {recent.length ? (
            recent.map((t) => (
              <TxRow key={t.id} t={t} onClick={() => setOpenId(t.id)} />
            ))
          ) : (
            <div className="rounded-[14px] border border-dashed border-line bg-white p-6 text-center text-sm text-muted">
              ຍັງບໍ່ມີລາຍການ ·{" "}
              <Link href="/add" className="font-semibold text-ac">
                ເພີ່ມລາຍການທຳອິດ
              </Link>
            </div>
          )}
        </div>
      </div>
      {openId && (
        <TxSheet id={openId} readOnly onClose={() => setOpenId(null)} />
      )}
    </div>
  );
}
