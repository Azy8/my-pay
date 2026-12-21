"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useFeedback } from "@/components/feedback";
import { TxForm } from "@/components/TxForm";
import { ErrorBox, Icon, ICONS, Loading } from "@/components/ui";
import { catName, dateFull, money } from "@/lib/format";
import { errCode, supabase } from "@/lib/supabase";
import { TX_SELECT, type Transaction } from "@/lib/types";

interface Props {
  id: string;
  onClose: () => void;
  /** Called after a successful save or delete so the parent can reload */
  onChanged?: () => void;
  /** View only (overview page): editing happens on the list page */
  readOnly?: boolean;
}

/** Detail (and edit, unless readOnly) of one transaction, as a modal over the current page. */
export function TxSheet({ id, onClose, onChanged, readOnly = false }: Props) {
  const dlg = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const { toast, confirm } = useFeedback();
  const [data, setData] = useState<{ t: Transaction } | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const d = dlg.current;
    if (d && !d.open) d.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    supabase
      .from("transactions")
      .select(TX_SELECT)
      .eq("id", id)
      .maybeSingle()
      .then(({ data: row, error }) => {
        if (error || !row) return setErr(`ບໍ່ພົບລາຍການ ${errCode(error)}`);
        setData({ t: row as unknown as Transaction });
      });
  }, [id]);

  function close() {
    dlg.current?.close();
    onClose();
  }

  async function del() {
    if (!data) return;
    const ok = await confirm({
      title: "ລົບລາຍການນີ້?",
      message: "ລົບແລ້ວກູ້ຄືນບໍ່ໄດ້",
      confirmText: "ລົບ",
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    const { error } = await supabase.from("transactions").delete().eq("id", data.t.id);
    setBusy(false);
    if (error) {
      console.error("delete failed", error);
      return toast(`ລົບບໍ່ສຳເລັດ ${errCode(error)}`, "error");
    }
    toast("ລົບລາຍການແລ້ວ");
    onChanged?.();
    close();
  }

  return (
    <dialog
      ref={dlg}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => e.target === dlg.current && close()} // click on the backdrop
      aria-labelledby="sheet-title"
      className="sheet-in mt-auto mb-0 max-h-[92dvh] w-full max-w-full overflow-y-auto rounded-t-2xl border-0 bg-paper p-0 text-ink backdrop:bg-black/45 md:m-auto md:max-w-[560px] md:rounded-2xl"
    >
      <div className="px-5">
        <div className="sticky top-0 z-10 -mx-5 flex h-14 items-center justify-between border-b border-line bg-paper px-3">
          <div className="w-11" />
          <h2 id="sheet-title" className="text-[17px] font-bold">
            {readOnly ? "ລາຍລະອຽດ" : "ລາຍລະອຽດ · ແກ້ໄຂ"}
          </h2>
          <button
            type="button"
            aria-label="ປິດ"
            onClick={close}
            className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-soft"
          >
            <Icon d={ICONS.close} size={20} width={2} />
          </button>
        </div>

        {err ? (
          <div className="py-6">
            <ErrorBox msg={err} />
          </div>
        ) : !data ? (
          <Loading />
        ) : readOnly ? (
          <Detail
            t={data.t}
            onEdit={() => {
              close();
              router.push(`/list?open=${data.t.id}`);
            }}
          />
        ) : (
          <div className="pt-4">
            <TxForm
              key={data.t.id}
              variant="sheet"
              initial={data.t}
              onSaved={() => {
                toast("ແກ້ໄຂລາຍການແລ້ວ");
                onChanged?.();
                close();
              }}
              extraActions={
                <button
                  type="button"
                  onClick={del}
                  disabled={busy}
                  className="h-[52px] w-24 rounded-xl border border-exp-line bg-white text-[15px] font-semibold text-exp"
                >
                  ລົບ
                </button>
              }
            />
          </div>
        )}
      </div>
    </dialog>
  );
}

function Detail({ t, onEdit }: { t: Transaction; onEdit: () => void }) {
  const inc = t.type === "inc";
  const rows: [string, string][] = [
    ["ໝວດ", catName(t)],
    ["ວັນທີ", dateFull(t.occurred_at)],
    ["ວິທີຈ່າຍ", t.pay_method === "transfer" ? "ໂອນ" : "ເງິນສົດ"],
    [inc ? "ໄດ້ມາຈາກ / ໝາຍເຫດ" : "ໝາຍເຫດ", t.note || "-"],
  ];
  return (
    <div className="pt-5">
      <div className="text-center">
        <div className="text-[13px] text-muted">{inc ? "ລາຍຮັບ" : "ລາຍຈ່າຍ"}</div>
        <div className={`mt-0.5 text-[34px] font-bold ${inc ? "text-ac" : "text-exp"}`}>
          {inc ? "+ " : "- "}
          {money(t.amount)} ₭
        </div>
      </div>
      <dl className="mt-4 rounded-[14px] border border-line bg-white px-3.5 py-1">
        {rows.map(([k, v], i) => (
          <div
            key={k}
            className={`flex justify-between gap-4 py-3 text-sm ${i < rows.length - 1 ? "border-b border-soft" : ""}`}
          >
            <dt className="flex-none text-muted">{k}</dt>
            <dd className="text-right font-semibold break-words">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="sticky bottom-0 -mx-5 mt-5 border-t border-line bg-paper px-5 py-3">
        <button
          type="button"
          onClick={onEdit}
          className="flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-ac text-[15px] font-semibold text-white"
        >
          ແກ້ໄຂໃນໜ້າລາຍການ
          <Icon d={ICONS.next} size={18} width={2} />
        </button>
      </div>
    </div>
  );
}
