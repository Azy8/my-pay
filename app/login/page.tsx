"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { ErrorBox, Icon, ICONS } from "@/components/ui";
import {
  getLastLogin,
  getRemember,
  loginIdToEmail,
  setRemember,
  supabase,
  supabaseConfigured,
} from "@/lib/supabase";

const noopSubscribe = () => () => {};

export default function LoginPage() {
  const router = useRouter();
  const { ready, session } = useAuth();
  // Saved values come from localStorage (browser only); null = user has not typed yet
  const savedId = useSyncExternalStore(noopSubscribe, getLastLogin, () => "");
  const savedRemember = useSyncExternalStore(noopSubscribe, getRemember, () => true);
  const [idEdit, setId] = useState<string | null>(null);
  const [rememberEdit, setRememberOn] = useState<boolean | null>(null);
  const id = idEdit ?? savedId;
  const remember = rememberEdit ?? savedRemember;
  const [pw, setPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [showForgot, setShowForgot] = useState(false);

  useEffect(() => {
    if (ready && session) router.replace("/");
  }, [ready, session, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (!id.trim() || !pw) return setErr("ກະລຸນາໃສ່ຊື່ຜູ້ໃຊ້ ແລະ ລະຫັດຜ່ານ");
    const email = loginIdToEmail(id);
    if (!email) return setErr("ຊື່ຜູ້ໃຊ້ໃຊ້ໄດ້ສະເພາະ ຕົວອັກສອນອັງກິດ, ຕົວເລກ ແລະ . - _");
    setBusy(true);
    setRemember(remember, id); // decides where the session is stored
    const { error } = await supabase.auth.signInWithPassword({ email, password: pw });
    setBusy(false);
    // Generic message on purpose: do not reveal whether the account exists
    if (error) setErr("ຊື່ຜູ້ໃຊ້ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ");
    else router.replace("/");
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-[420px] flex-col px-6 pt-[72px] pb-8">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-ac">
        <Icon d={ICONS.wallet} size={28} stroke="#fff" />
      </div>
      <h1 className="mt-5 mb-1.5 text-[26px] font-bold">ຈົດລາຍຮັບ-ລາຍຈ່າຍ</h1>
      <p className="text-sm leading-relaxed text-muted">
        ຈົດວ່າແຕ່ລະເດືອນໃຊ້ເງິນໄປກັບຫຍັງແດ່ ແລ້ວເບິ່ງຍອດລວມວ່າເງິນຫາຍໄປໃສ
      </p>

      {!supabaseConfigured && (
        <div className="mt-6">
          <ErrorBox msg="ຍັງບໍ່ໄດ້ຕັ້ງຄ່າ Supabase (.env.local)" />
        </div>
      )}

      <form onSubmit={submit} className="mt-10 flex flex-col" noValidate>
        <label htmlFor="ph" className="text-[13px] font-semibold">
          ຊື່ຜູ້ໃຊ້
        </label>
        <input
          id="ph"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="ເຊັ່ນ example@..."
          value={id}
          onChange={(e) => setId(e.target.value)}
          className="mt-2 h-12 rounded-xl border border-line bg-white px-3.5 text-[15px] outline-ac"
        />
        <label htmlFor="pw" className="mt-4 text-[13px] font-semibold">
          ລະຫັດຜ່ານ
        </label>
        <div className="relative mt-2">
          <input
            id="pw"
            type={showPw ? "text" : "password"}
            autoComplete="current-password"
            placeholder="••••••••"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            className="h-12 w-full rounded-xl border border-line bg-white pr-12 pl-3.5 text-[15px] outline-ac"
          />
          <button
            type="button"
            onClick={() => setShowPw((v) => !v)}
            aria-label={showPw ? "ເຊື່ອງລະຫັດຜ່ານ" : "ສະແດງລະຫັດຜ່ານ"}
            aria-pressed={showPw}
            aria-controls="pw"
            className="absolute top-0.5 right-0.5 flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:text-ink"
          >
            <Icon d={showPw ? ICONS.eyeOff : ICONS.eye} size={20} width={1.8} />
          </button>
        </div>
        <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRememberOn(e.target.checked)}
            className="h-5 w-5 accent-ac"
          />
          ຈື່ຂ້ອຍໄວ້ (ບໍ່ຕ້ອງເຂົ້າສູ່ລະບົບໃໝ່)
        </label>
        <p className="-mt-1 text-xs text-muted">ບໍ່ຕິກ ຖ້າໃຊ້ເຄື່ອງຂອງຄົນອື່ນ</p>
        {err && (
          <div className="mt-4">
            <ErrorBox msg={err} />
          </div>
        )}
        <button
          type="submit"
          disabled={busy}
          className="mt-6 h-[52px] rounded-xl bg-ac text-base font-semibold text-white"
        >
          {busy ? "ກຳລັງເຂົ້າ…" : "ເຂົ້າສູ່ລະບົບ"}
        </button>
      </form>
      <div className="mt-2 text-center">
        <button
          type="button"
          onClick={() => setShowForgot((v) => !v)}
          className="p-3.5 text-[13px] font-semibold text-ac"
        >
          ລືມລະຫັດຜ່ານ?
        </button>
        {showForgot && (
          <p className="text-[13px] text-muted">ກະລຸນາຕິດຕໍ່ຜູ້ດູແລລະບົບ ເພື່ອຕັ້ງລະຫັດຜ່ານໃໝ່</p>
        )}
      </div>
      <div className="mt-auto pt-8 text-center text-xs leading-relaxed text-muted">
        ຂໍ້ມູນຂອງເຈົ້າເບິ່ງໄດ້ສະເພາະເຈົ້າຄົນດຽວ
      </div>
    </main>
  );
}
