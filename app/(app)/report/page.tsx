"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { CatBars, ErrorBox, Icon, ICONS, Loading } from "@/components/ui";
import {
  catName,
  dateFull,
  cycleLabel,
  cycleOf,
  monthRange,
  monthStartDay,
  sumByCategory,
  totals,
  money,
} from "@/lib/format";
import { fetchAll } from "@/lib/paging";
import { errCode, supabase } from "@/lib/supabase";
import { TX_SELECT, type Transaction } from "@/lib/types";

/** OWASP CSV-injection guard: neutralise cells that a spreadsheet would treat as a formula */
function csvCell(v: string | number): string {
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

export default function ReportPage() {
  const { profile } = useAuth();
  const sd = monthStartDay(profile);
  /** 0 = the budget month we are in now, -1 = the one before, ... */
  const [offset, setOffset] = useState(0);
  const ym = cycleOf(new Date(), sd, offset);
  const [res, setRes] = useState<{ key: string; txs: Transaction[] } | null>(
    null,
  );
  const [err, setErr] = useState("");
  const key = `${ym.y}-${ym.m}-${sd}`;
  const txs = res?.key === key ? res.txs : null; // null while the selected month loads

  useEffect(() => {
    const { from, to } = monthRange(ym.y, ym.m, sd);
    const k = `${ym.y}-${ym.m}-${sd}`;
    // whole month in batches, so totals and CSV include every row
    fetchAll<Transaction>((a, b) =>
      supabase
        .from("transactions")
        .select(TX_SELECT)
        .gte("occurred_at", from)
        .lt("occurred_at", to)
        .order("occurred_at")
        .order("id")
        .range(a, b),
    ).then(
      (txs) => {
        setErr("");
        setRes({ key: k, txs });
      },
      (e) => {
        console.error("load report failed", e);
        setErr(`ໂຫຼດຂໍ້ມູນບໍ່ສຳເລັດ ${errCode(e)}`);
        setRes({ key: k, txs: [] });
      },
    );
  }, [ym.y, ym.m, sd]);

  const view = useMemo(() => {
    if (!txs) return null;
    return { tot: totals(txs), cats: sumByCategory(txs) };
  }, [txs]);

  const shift = (d: number) => setOffset((o) => o + d);

  function exportCsv() {
    if (!txs) return;
    const head = ["ວັນທີ", "ປະເພດ", "ໝວດ", "ຈຳນວນ (₭)", "ວິທີຈ່າຍ", "ໝາຍເຫດ"];
    const lines = txs.map((t) =>
      [
        dateFull(t.occurred_at),
        t.type === "inc" ? "ລາຍຮັບ" : "ລາຍຈ່າຍ",
        catName(t),
        t.amount,
        t.pay_method === "transfer" ? "ໂອນ" : "ເງິນສົດ",
        t.note,
      ]
        .map(csvCell)
        .join(","),
    );
    // BOM so Excel reads Lao text as UTF-8
    const blob = new Blob(
      ["\uFEFF" + [head.map(csvCell).join(","), ...lines].join("\r\n")],
      {
        type: "text/csv;charset=utf-8",
      },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `report-${ym.y}-${String(ym.m + 1).padStart(2, "0")}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="flex flex-col gap-3.5 md:max-w-[720px]">
      <div className="bg-panel flex items-center justify-between">
        <h1 className="text-[22px] font-bold md:text-2xl">ລາຍງານ</h1>
        <div className="flex h-11 items-center gap-1 rounded-xl border border-line bg-white px-1.5">
          <button
            type="button"
            aria-label="ເດືອນກ່ອນ"
            onClick={() => shift(-1)}
            className="no-print flex h-8 w-8 items-center justify-center"
          >
            <Icon d={ICONS.back} size={16} width={2} />
          </button>
          <div className="px-1 text-sm font-semibold">
            {cycleLabel(ym.y, ym.m, sd)}
          </div>
          <button
            type="button"
            aria-label="ເດືອນຕໍ່ໄປ"
            onClick={() => shift(1)}
            className="no-print flex h-8 w-8 items-center justify-center"
          >
            <Icon d={ICONS.next} size={16} width={2} />
          </button>
        </div>
      </div>

      {err && <ErrorBox msg={err} />}
      {!view ? (
        <Loading />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3">
            <div className="rounded-[14px] border border-line bg-white p-3">
              <div className="text-xs text-muted">ລາຍຮັບ</div>
              <div className="mt-0.5 text-[17px] font-bold text-ac">
                {money(view.tot.inc)}
              </div>
            </div>
            <div className="rounded-[14px] border border-line bg-white p-3">
              <div className="text-xs text-muted">ລາຍຈ່າຍ</div>
              <div className="mt-0.5 text-[17px] font-bold text-exp">
                {money(view.tot.exp)}
              </div>
            </div>
            <div className="col-span-2 rounded-[14px] border border-line bg-white p-3 md:col-span-1">
              <div className="text-xs text-muted">ເຫຼືອ</div>
              <div className="mt-0.5 text-[17px] font-bold">
                {view.tot.left < 0 ? "-" : ""}
                {money(Math.abs(view.tot.left))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-white p-3.5">
            <div className="mb-3 text-sm font-bold">ເງິນຫາຍໄປກັບຫຍັງ ເດືອນນີ້</div>
            <CatBars cats={view.cats} />
          </div>

          <div className="no-print flex gap-2.5">
            <button
              type="button"
              onClick={exportCsv}
              disabled={!txs?.length}
              className="h-12 flex-1 rounded-xl border border-line bg-white text-sm font-semibold"
            >
              ດາວໂຫຼດ Excel (CSV)
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="h-12 flex-1 rounded-xl bg-ac text-sm font-semibold text-white"
            >
              ດາວໂຫຼດ PDF
            </button>
          </div>
        </>
      )}
    </div>
  );
}
