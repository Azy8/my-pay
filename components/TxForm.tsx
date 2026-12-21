"use client";

import { useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { useFeedback } from "@/components/feedback";
import { Chip, ErrorBox, Segmented } from "@/components/ui";
import { money, parseMoney, toLocalInput } from "@/lib/format";
import { errCode, supabase } from "@/lib/supabase";
import type { PayMethod, Transaction, TxType } from "@/lib/types";

interface Props {
  /** Present = edit mode */
  initial?: Transaction;
  onSaved: (id: string) => void;
  /** "page": button fixed above the mobile tab bar; "sheet": button at the bottom of a modal */
  variant?: "page" | "sheet";
  /** Extra buttons next to Save (e.g. Delete) */
  extraActions?: React.ReactNode;
}

const NOTE_HINT: Record<TxType, string> = {
  exp: "ເຊັ່ນ ກິນເຂົ້າກັບໝູ່",
  inc: "ໄດ້ມາຈາກ… ເຊັ່ນ ເງິນເດືອນບໍລິສັດ...",
};

export function TxForm({
  initial,
  onSaved,
  variant = "page",
  extraActions,
}: Props) {
  const { session, categories } = useAuth();
  const { confirm } = useFeedback();
  const editing = Boolean(initial);

  const [type, setType] = useState<TxType>(initial?.type ?? "exp");
  const [amount, setAmount] = useState(initial ? money(initial.amount) : "");
  const [catId, setCatId] = useState<string | null>(
    initial?.category_id ?? null,
  );
  const [when, setWhen] = useState(() =>
    toLocalInput(initial?.occurred_at ?? new Date().toISOString()),
  );
  const [pay, setPay] = useState<PayMethod>(initial?.pay_method ?? "transfer");
  const [note, setNote] = useState(initial?.note ?? "");

  const [busy, setBusy] = useState(false);
  /** Server/save error: shown at the bottom (not tied to one field) */
  const [err, setErr] = useState("");
  /** Validation errors: shown right under the field they belong to */
  const [fieldErr, setFieldErr] = useState<{ amount?: string; when?: string }>(
    {},
  );
  const amtRef = useRef<HTMLInputElement>(null);
  const whenRef = useRef<HTMLInputElement>(null);

  const cats = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type],
  );
  // Fall back to the first category of the current type
  const cat =
    catId && cats.some((c) => c.id === catId) ? catId : (cats[0]?.id ?? null);

  async function save() {
    setErr("");
    const amt = parseMoney(amount);
    const fe: { amount?: string; when?: string } = {};
    if (!amt || amt <= 0) fe.amount = "ກະລຸນາໃສ່ຈຳນວນເງິນ";
    if (!when) fe.when = "ກະລຸນາເລືອກວັນທີ";
    setFieldErr(fe);
    if (fe.amount || fe.when) {
      // take the user to the first field that needs fixing
      const el = fe.amount ? amtRef.current : whenRef.current;
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (!session) return;
    if (
      editing &&
      !(await confirm({
        title: "ບັນທຶກການແກ້ໄຂ?",
        message: `${type === "inc" ? "ລາຍຮັບ" : "ລາຍຈ່າຍ"} ${money(amt)} ₭`,
        confirmText: "ບັນທຶກ",
      }))
    )
      return;

    setBusy(true);
    try {
      const row = {
        type,
        amount: amt,
        category_id: cat,
        occurred_at: new Date(when).toISOString(),
        pay_method: pay,
        note: note.trim().slice(0, 200),
      };
      const res = initial
        ? await supabase
            .from("transactions")
            .update(row)
            .eq("id", initial.id)
            .select("id")
            .single()
        : await supabase.from("transactions").insert(row).select("id").single();
      if (res.error) throw res.error;
      onSaved(res.data.id);
    } catch (e) {
      console.error("save transaction failed", e);
      setErr(`ບັນທຶກບໍ່ສຳເລັດ ກະລຸນາລອງໃໝ່ ${errCode(e)}`);
    } finally {
      setBusy(false);
    }
  }

  const accent = type === "exp" ? "bg-exp" : "bg-ac";
  const accentText = type === "exp" ? "text-exp" : "text-ac";
  const footer =
    variant === "page"
      ? "no-print fixed inset-x-0 bottom-[calc(max(12px,env(safe-area-inset-bottom))+76px)] z-40 px-5 md:static md:mt-6 md:px-0"
      : "sticky bottom-0 -mx-5 mt-5 border-t border-line bg-paper px-5 py-3";

  return (
    <>
      <div
        className={`flex flex-col gap-3.5 ${variant === "page" ? "bg-panel" : ""}`}
      >
        <Segmented
          value={type}
          onChange={setType}
          options={[
            ["exp", "ລາຍຈ່າຍ"],
            ["inc", "ລາຍຮັບ"],
          ]}
        />

        <div>
          <div
            className={`rounded-2xl border bg-white px-4 py-3.5 ${fieldErr.amount ? "field-err border-exp" : "border-line"}`}
          >
            <label htmlFor="amt" className="text-[13px] text-muted">
              ຈຳນວນເງິນ
            </label>
            <div className="mt-0.5 flex items-baseline gap-2">
              <input
                id="amt"
                ref={amtRef}
                aria-invalid={Boolean(fieldErr.amount)}
                aria-describedby={fieldErr.amount ? "amt-err" : undefined}
                inputMode="numeric"
                autoComplete="off"
                placeholder="0"
                value={amount}
                onChange={(e) => {
                  const n = parseMoney(e.target.value);
                  setAmount(
                    Number.isNaN(n) ? "" : money(Math.min(n, 999_999_999_999)),
                  );
                  if (fieldErr.amount)
                    setFieldErr((f) => ({ ...f, amount: undefined }));
                }}
                className={`min-w-0 flex-1 bg-transparent text-[34px] font-bold outline-none ${accentText}`}
              />
              <span className="text-xl font-semibold text-muted">₭</span>
            </div>
          </div>
          <FieldError id="amt-err" msg={fieldErr.amount} />
        </div>

        <div>
          <div className="mb-2 text-[13px] font-semibold">ໝວດໝູ່</div>
          <div className="flex flex-wrap gap-2">
            {cats.map((c) => (
              <Chip key={c.id} on={cat === c.id} onClick={() => setCatId(c.id)}>
                {c.name}
              </Chip>
            ))}
            {!cats.length && (
              <div className="text-sm text-muted">ເພີ່ມໝວດໄດ້ໃນໜ້າຕັ້ງຄ່າ</div>
            )}
          </div>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-2.5">
          <div className="min-w-0">
            <label htmlFor="dt" className="text-[13px] font-semibold">
              ວັນທີ
            </label>
            <input
              id="dt"
              ref={whenRef}
              type="datetime-local"
              value={when}
              aria-invalid={Boolean(fieldErr.when)}
              aria-describedby={fieldErr.when ? "dt-err" : undefined}
              onChange={(e) => {
                setWhen(e.target.value);
                if (fieldErr.when)
                  setFieldErr((f) => ({ ...f, when: undefined }));
              }}
              className={`mt-1.5 block h-[46px] w-full min-w-0 appearance-none rounded-xl border bg-white px-2.5 text-left text-sm ${
                fieldErr.when ? "field-err border-exp" : "border-line"
              }`}
            />
            <FieldError id="dt-err" msg={fieldErr.when} />
          </div>
          <div className="min-w-0">
            <div className="text-[13px] font-semibold">ວິທີຈ່າຍ</div>
            <div className="mt-1.5">
              <Segmented
                value={pay}
                onChange={setPay}
                options={[
                  ["cash", "ເງິນສົດ"],
                  ["transfer", "ໂອນ"],
                ]}
              />
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="nt" className="text-[13px] font-semibold">
            {type === "inc" ? "ໝາຍເຫດ · ໄດ້ມາຈາກ" : "ໝາຍເຫດ"}
          </label>
          <input
            id="nt"
            maxLength={200}
            placeholder={NOTE_HINT[type]}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="mt-1.5 h-[46px] w-full rounded-xl border border-line bg-white px-3 text-sm placeholder:text-[#8A8A84]"
          />
        </div>

        {err && <ErrorBox msg={err} />}
      </div>

      <div className={footer}>
        <div
          className={`flex gap-2.5 ${variant === "page" ? "mx-auto max-w-[480px] md:mx-0 md:max-w-none" : ""}`}
        >
          <button
            type="button"
            disabled={busy}
            onClick={save}
            className={`h-[52px] flex-1 rounded-xl text-base font-semibold text-white shadow-[0_6px_18px_rgba(42,42,42,0.18)] md:shadow-none ${accent}`}
          >
            {busy ? "ກຳລັງບັນທຶກ…" : editing ? "ບັນທຶກການແກ້ໄຂ" : "ບັນທຶກລາຍການ"}
          </button>
          {extraActions}
        </div>
      </div>
    </>
  );
}

/** Small red message directly under the field it belongs to. */
function FieldError({ id, msg }: { id: string; msg?: string }) {
  if (!msg) return null;
  return (
    <p
      id={id}
      role="alert"
      className="mt-1.5 flex items-center gap-1.5 px-1 text-[13px] font-semibold text-exp-deep"
    >
      <span
        aria-hidden="true"
        className="flex h-4 w-4 flex-none items-center justify-center rounded-full bg-exp text-[11px] text-white"
      >
        !
      </span>
      {msg}
    </p>
  );
}
