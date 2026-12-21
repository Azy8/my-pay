"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import {
  DEFAULT_DIM,
  loadBackground,
  loadDim,
  removeBackground,
  saveBackground,
  saveDim,
} from "@/lib/background";

interface BgState {
  url: string | null;
  dim: number;
  setImage: (f: File) => Promise<void>;
  clear: () => Promise<void>;
  setDim: (v: number) => void;
}

const Ctx = createContext<BgState | null>(null);

/** Provides the user's background picture and paints it behind the app. */
export function BackgroundProvider({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  const uid = session?.user.id ?? null;
  const [bg, setBg] = useState<{ uid: string; url: string | null; dim: number } | null>(null);

  useEffect(() => {
    if (!uid) return;
    let url: string | null = null;
    loadBackground(uid).then((blob) => {
      url = blob ? URL.createObjectURL(blob) : null;
      setBg({ uid, url, dim: loadDim(uid) });
    });
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [uid]);

  const cur = bg && bg.uid === uid ? bg : null;

  const setImage = useCallback(
    async (f: File) => {
      if (!uid) return;
      const blob = await saveBackground(uid, f);
      setBg((p) => {
        if (p?.url) URL.revokeObjectURL(p.url);
        return { uid, url: URL.createObjectURL(blob), dim: p?.dim ?? loadDim(uid) };
      });
    },
    [uid],
  );

  const clear = useCallback(async () => {
    if (!uid) return;
    await removeBackground(uid);
    setBg((p) => {
      if (p?.url) URL.revokeObjectURL(p.url);
      return { uid, url: null, dim: p?.dim ?? DEFAULT_DIM };
    });
  }, [uid]);

  const setDim = useCallback(
    (v: number) => {
      if (!uid) return;
      saveDim(uid, v);
      setBg((p) => ({ uid, url: p?.url ?? null, dim: v }));
    },
    [uid],
  );

  return (
    <Ctx.Provider value={{ url: cur?.url ?? null, dim: cur?.dim ?? DEFAULT_DIM, setImage, clear, setDim }}>
      {cur?.url && (
        <div aria-hidden="true" className="no-print pointer-events-none fixed inset-0 z-0">
          <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${cur.url}")` }} />
          {/* dark veil: darker picture = cream cards stand out more */}
          <div className="absolute inset-0 bg-[#2b241c]" style={{ opacity: cur.dim / 100 }} />
        </div>
      )}
      {children}
    </Ctx.Provider>
  );
}

export function useBackground(): BgState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useBackground must be used inside BackgroundProvider");
  return v;
}

/**
 * Marks page content when a background picture is set. Each section then gets
 * its own frosted card (see .bg-panel in globals.css) with gaps between them,
 * so the picture shows through. Without a picture nothing changes.
 */
export function BgSurface({ children }: { children: React.ReactNode }) {
  const { url } = useBackground();
  return <div className={url ? "with-bg" : undefined}>{children}</div>;
}
