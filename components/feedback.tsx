"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

/* ===================== Toast (slides down from the top) ===================== */

type ToastKind = "ok" | "error";
interface ToastItem {
  id: number;
  text: string;
  kind: ToastKind;
}

interface FeedbackApi {
  toast: (text: string, kind?: ToastKind) => void;
  confirm: (opts: ConfirmOpts) => Promise<boolean>;
}

interface ConfirmOpts {
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}

const Ctx = createContext<FeedbackApi | null>(null);

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const layerRef = useRef<HTMLDivElement>(null);
  const seq = useRef(0);

  const toast = useCallback((text: string, kind: ToastKind = "ok") => {
    const id = ++seq.current;
    setToasts((t) => [...t.slice(-2), { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
  }, []);

  // The toast layer is a popover so it sits above open modal dialogs (top layer).
  useEffect(() => {
    const el = layerRef.current;
    if (!el || typeof el.showPopover !== "function") return;
    if (toasts.length) {
      if (el.matches(":popover-open")) el.hidePopover(); // re-open = move to the top
      el.showPopover();
    } else if (el.matches(":popover-open")) {
      el.hidePopover();
    }
  }, [toasts]);

  /* ---------- Confirm modal ---------- */
  const [opts, setOpts] = useState<ConfirmOpts | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const dlgRef = useRef<HTMLDialogElement>(null);

  const confirm = useCallback((o: ConfirmOpts) => {
    setOpts(o);
    return new Promise<boolean>((res) => {
      resolver.current = res;
    });
  }, []);

  useEffect(() => {
    const d = dlgRef.current;
    if (opts && d && !d.open) d.showModal();
  }, [opts]);

  const finish = (v: boolean) => {
    resolver.current?.(v);
    resolver.current = null;
    dlgRef.current?.close();
    setOpts(null);
  };

  return (
    <Ctx.Provider value={{ toast, confirm }}>
      {children}

      <div
        ref={layerRef}
        popover="manual"
        aria-live="polite"
        role="status"
        className="pointer-events-none fixed inset-x-0 top-0 m-0 flex w-full max-w-none flex-col items-center gap-2 overflow-visible border-0 bg-transparent p-3 pt-[max(12px,env(safe-area-inset-top))]"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="toast-in pointer-events-auto flex w-[min(92vw,440px)] items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3.5 text-ink shadow-[0_10px_30px_rgba(42,42,42,0.16)]"
          >
            <span
              className={`flex h-9 w-9 flex-none items-center justify-center rounded-full ${
                t.kind === "ok" ? "bg-inc-soft text-ac" : "bg-exp-soft text-exp"
              }`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={t.kind === "ok" ? "M5 12l5 5 9-10" : "M12 7v6M12 17v.01"} />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[15px] font-semibold leading-snug">{t.text}</div>
              <div className="text-xs text-muted">{t.kind === "ok" ? "ສຳເລັດ" : "ກະລຸນາລອງໃໝ່"}</div>
            </div>
          </div>
        ))}
      </div>

      <dialog
        ref={dlgRef}
        onCancel={(e) => {
          e.preventDefault();
          finish(false);
        }}
        aria-labelledby="confirm-title"
        className="m-auto w-[min(92vw,380px)] rounded-2xl border-0 bg-white p-0 text-ink shadow-xl backdrop:bg-black/45"
      >
        {opts && (
          <div className="p-5">
            <h2 id="confirm-title" className="text-lg font-bold">
              {opts.title}
            </h2>
            {opts.message && <p className="mt-1.5 text-sm leading-relaxed text-muted">{opts.message}</p>}
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => finish(false)}
                className="h-12 flex-1 rounded-xl border border-line bg-white text-[15px] font-semibold"
              >
                {opts.cancelText ?? "ຍົກເລີກ"}
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => finish(true)}
                className={`h-12 flex-1 rounded-xl text-[15px] font-semibold text-white ${
                  opts.danger ? "bg-exp" : "bg-ac"
                }`}
              >
                {opts.confirmText ?? "ຢືນຢັນ"}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </Ctx.Provider>
  );
}

export function useFeedback(): FeedbackApi {
  const v = useContext(Ctx);
  if (!v) throw new Error("useFeedback must be used inside FeedbackProvider");
  return v;
}
