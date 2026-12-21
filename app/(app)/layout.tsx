"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { BackgroundProvider, BgSurface } from "@/components/Background";
import { Icon, ICONS, Loading } from "@/components/ui";

const NAV = [
  { href: "/", label: "ພາບລວມ", d: ICONS.home },
  { href: "/list", label: "ລາຍການ", d: ICONS.list },
  { href: "/add", label: "ເພີ່ມ", d: ICONS.plus },
  { href: "/report", label: "ລາຍງານ", d: ICONS.report },
  { href: "/settings", label: "ຕັ້ງຄ່າ", d: ICONS.settings },
];

function isActive(path: string, href: string) {
  const p = path.replace(/\/$/, "") || "/";
  if (href === "/") return p === "/";
  if (href === "/list") return p === "/list";
  return p === href;
}

/** Client-side guard: every page below requires a signed-in user. Data access itself is enforced by RLS. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  const { ready, session, profile } = useAuth();
  const router = useRouter();
  const path = usePathname();

  useEffect(() => {
    if (ready && !session) router.replace("/login");
  }, [ready, session, router]);

  if (!ready || !session) return <Loading />;

  const name = profile?.display_name || profile?.phone || "";

  return (
    <BackgroundProvider>
    <div className="relative z-10 flex min-h-dvh">
      {/* Desktop sidebar */}
      <aside className="no-print sticky top-0 hidden h-dvh w-[220px] flex-none flex-col gap-1 border-r border-line bg-white px-3 py-5 md:flex">
        <div className="flex items-center gap-2.5 px-2 pb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-ac">
            <Icon d={ICONS.wallet} size={18} stroke="#fff" />
          </div>
          <div className="truncate text-[15px] font-bold">{name}</div>
        </div>
        {NAV.map((n) => {
          const on = isActive(path, n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-current={on ? "page" : undefined}
              className={`flex h-11 items-center gap-2.5 rounded-[10px] px-3 text-sm font-semibold ${
                on ? "bg-inc-soft text-inc-deep" : "text-[#4A4A46] hover:bg-paper"
              }`}
            >
              <Icon d={n.d} size={18} />
              {n.label === "ເພີ່ມ" ? "ເພີ່ມລາຍການ" : n.label}
            </Link>
          );
        })}
      </aside>

      <main className="min-w-0 flex-1 pb-28 md:pb-10">
        <div className="mx-auto w-full max-w-[480px] px-5 pt-5 md:max-w-[1040px] md:px-8 md:pt-6">
          <BgSurface>{children}</BgSurface>
        </div>
      </main>

      {/* Mobile bottom tabs: floating, frosted glass */}
      <nav
        aria-label="ເມນູຫຼັກ"
        className="app-nav no-print fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-50 flex gap-1 rounded-[26px] border-[1.5px] border-[#cfc4b2] bg-[#fbfaf7]/90 p-1.5 shadow-[0_0_0_1px_rgba(255,255,255,0.7),0_10px_30px_rgba(30,24,16,0.30)] backdrop-blur-xl backdrop-saturate-150 md:hidden"
      >
        {NAV.map((n) => {
          const on = isActive(path, n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-current={on ? "page" : undefined}
              className={`flex h-[54px] min-w-0 flex-1 flex-col items-center justify-center gap-[3px] rounded-[20px] text-[11px] font-semibold transition-colors ${
                on ? "bg-ac/15 text-ac ring-1 ring-ac/25" : "text-ink active:bg-soft"
              }`}
            >
              <Icon d={n.d} size={22} />
              <span className="max-w-full truncate px-0.5">{n.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
    </BackgroundProvider>
  );
}
