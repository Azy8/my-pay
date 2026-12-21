"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { BackgroundSetting } from "@/components/BackgroundSetting";
import { ColorPicker } from "@/components/ColorPicker";
import { useFeedback } from "@/components/feedback";
import { ErrorBox, Icon, ICONS, Segmented } from "@/components/ui";
import { money, parseMoney } from "@/lib/format";
import { errCode, supabase } from "@/lib/supabase";
import type { Profile, TxType } from "@/lib/types";

function Toggle({
  on,
  label,
  onChange,
}: {
  on: boolean;
  label: string;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-[26px] w-11 flex-none rounded-full ${on ? "bg-ac" : "bg-[#C9C4BA]"}`}
    >
      <span
        className="absolute top-[3px] h-5 w-5 rounded-full bg-white transition-[left]"
        style={{ left: on ? 21 : 3 }}
      />
    </button>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const {
    profile,
    categories,
    reloadProfile,
    reloadCategories,
    signOut,
    session,
  } = useAuth();
  const { toast, confirm } = useFeedback();
  // null = "not edited yet, show the saved value"
  const [nameEdit, setName] = useState<string | null>(null);
  const [budgetEdit, setBudget] = useState<string | null>(null);
  const [newCat, setNewCat] = useState("");
  const [newType, setNewType] = useState<TxType>("exp");
  const [err, setErr] = useState("");

  const name = nameEdit ?? profile?.display_name ?? "";
  const budget =
    budgetEdit ??
    (profile?.monthly_budget ? money(profile.monthly_budget) : "");

  async function patch(p: Partial<Profile>, okText: string): Promise<boolean> {
    if (!session) return false;
    setErr("");
    const { error } = await supabase
      .from("profiles")
      .update(p)
      .eq("id", session.user.id);
    await reloadProfile();
    if (error) {
      console.error("save profile failed", error);
      toast(`ບັນທຶກບໍ່ສຳເລັດ ${errCode(error)}`, "error");
      return false;
    }
    toast(okText);
    return true;
  }

  async function saveProfile() {
    const b = parseMoney(budget);
    const ok = await patch(
      {
        display_name: name.trim().slice(0, 60),
        monthly_budget: Number.isNaN(b) ? 0 : b,
      },
      "ບັນທຶກຂໍ້ມູນແລ້ວ",
    );
    if (ok) {
      setName(null);
      setBudget(null);
    }
  }

  async function addCat() {
    const n = newCat.trim();
    if (!n) return;
    setErr("");
    const sort =
      Math.max(
        0,
        ...categories
          .filter((c) => c.type === newType && c.sort < 99)
          .map((c) => c.sort),
      ) + 1;
    const { error } = await supabase
      .from("categories")
      .insert({ name: n.slice(0, 40), type: newType, sort });
    if (error) {
      console.error("add category failed", error);
      setErr(
        error.code === "23505" ? "ມີໝວດນີ້ແລ້ວ" : `ເພີ່ມໝວດບໍ່ສຳເລັດ ${errCode(error)}`,
      );
    } else {
      setNewCat("");
      toast(`ເພີ່ມໝວດ "${n}" ແລ້ວ`);
    }
    await reloadCategories();
  }

  async function delCat(id: string, n: string) {
    const ok = await confirm({
      title: `ລົບໝວດ "${n}"?`,
      message: 'ລາຍການເກົ່າໃນໝວດນີ້ຈະກາຍເປັນ "ບໍ່ມີໝວດ"',
      confirmText: "ລົບ",
      danger: true,
    });
    if (!ok) return;
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) toast(`ລົບໝວດບໍ່ສຳເລັດ ${errCode(error)}`, "error");
    else toast(`ລົບໝວດ "${n}" ແລ້ວ`);
    await reloadCategories();
  }

  async function logout() {
    const ok = await confirm({
      title: "ອອກຈາກລະບົບ?",
      confirmText: "ອອກຈາກລະບົບ",
      danger: true,
    });
    if (!ok) return;
    await signOut();
    toast("ອອກຈາກລະບົບແລ້ວ");
    router.replace("/login");
  }

  if (!profile) return null;
  const initial = (profile.display_name || profile.phone || "?")
    .trim()
    .charAt(0);
  const card = "rounded-2xl border border-line bg-white p-3.5";

  return (
    <div className="flex flex-col gap-3.5 md:max-w-[640px]">
      <h1 className="bg-panel text-[22px] font-bold md:text-2xl">ຕັ້ງຄ່າ</h1>

      <div className={`${card} flex flex-col gap-3`}>
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-ac text-lg font-bold text-white">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[15px] font-bold">
              {profile.display_name || "ຍັງບໍ່ໄດ້ຕັ້ງຊື່"}
            </div>
            <div className="text-xs text-muted">{profile.phone}</div>
          </div>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2">
          <div>
            <label htmlFor="nm" className="text-[13px] font-semibold">
              ຊື່
            </label>
            <input
              id="nm"
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-line px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="bg" className="text-[13px] font-semibold">
              ງົບຕໍ່ເດືອນ (₭)
            </label>
            <input
              id="bg"
              inputMode="numeric"
              placeholder="0"
              value={budget}
              onChange={(e) => {
                const n = parseMoney(e.target.value);
                setBudget(Number.isNaN(n) ? "" : money(n));
              }}
              className="mt-1.5 h-11 w-full rounded-xl border border-line px-3 text-sm"
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={saveProfile}
            className="h-11 rounded-xl bg-ac px-5 text-sm font-semibold text-white"
          >
            ບັນທຶກ
          </button>
        </div>
      </div>

      <div className={card}>
        <div className="text-sm font-bold">ສີຂອງແອັບ</div>
        <div className="mt-3">
          <ColorPicker
            value={profile.accent}
            onPick={(hex) => patch({ accent: hex }, "ປ່ຽນສີແລ້ວ")}
          />
        </div>
      </div>

      <BackgroundSetting />

      <div className={card}>
        <div className="text-sm font-bold">ໝວດໝູ່</div>
        <div className="mt-2 flex flex-wrap gap-2">
          {categories.map((c) => (
            <span
              key={c.id}
              className={`flex h-9 items-center gap-1 rounded-full pr-1 pl-3.5 text-[13px] font-semibold ${
                c.type === "inc"
                  ? "bg-inc-soft text-inc-deep"
                  : "bg-exp-soft text-exp-deep"
              }`}
            >
              {c.name}
              <button
                type="button"
                aria-label={`ລົບໝວດ ${c.name}`}
                onClick={() => delCat(c.id, c.name)}
                className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-black/10"
              >
                <Icon d={ICONS.close} size={12} width={2.5} />
              </button>
            </span>
          ))}
        </div>
        {/* Phone: type selector on its own row, then name + button */}
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="sm:w-44">
            <Segmented
              size="sm"
              value={newType}
              onChange={setNewType}
              options={[
                ["exp", "ລາຍຈ່າຍ"],
                ["inc", "ລາຍຮັບ"],
              ]}
            />
          </div>
          <div className="flex min-w-0 flex-1 gap-2">
            <input
              aria-label="ຊື່ໝວດໃໝ່"
              placeholder="ຊື່ໝວດໃໝ່"
              maxLength={40}
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addCat()}
              className="h-11 min-w-0 flex-1 rounded-xl border border-line px-3 text-sm"
            />
            <button
              type="button"
              onClick={addCat}
              className="h-11 flex-none rounded-xl border border-ac bg-white px-3.5 text-[13px] font-semibold text-ac"
            >
              + ເພີ່ມໝວດ
            </button>
          </div>
        </div>
      </div>

      <div className={`${card} py-0`}>
        <div className="flex min-h-[54px] items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">ເຕືອນເມື່ອໃຊ້ເກີນງົບ</div>
            <div className="text-xs text-muted">
              {profile.monthly_budget
                ? `ງົບຕໍ່ເດືອນ ${money(profile.monthly_budget)} ₭`
                : "ຕັ້ງງົບຢູ່ດ້ານເທິງ"}
            </div>
          </div>
          <Toggle
            label="ເຕືອນເມື່ອໃຊ້ເກີນງົບ"
            on={profile.budget_alert}
            onChange={(v) =>
              patch(
                { budget_alert: v },
                v ? "ເປີດການເຕືອນງົບແລ້ວ" : "ປິດການເຕືອນງົບແລ້ວ",
              )
            }
          />
        </div>
      </div>

      {err && <ErrorBox msg={err} />}

      <button
        type="button"
        onClick={logout}
        className="flex h-12 items-center justify-center gap-2 rounded-xl border border-exp-line bg-white text-sm font-semibold text-exp"
      >
        <Icon d={ICONS.logout} size={18} />
        ອອກຈາກລະບົບ
      </button>
    </div>
  );
}
