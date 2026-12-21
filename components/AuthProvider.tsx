"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { Category, Profile } from "@/lib/types";

interface AuthState {
  ready: boolean;
  session: Session | null;
  profile: Profile | null;
  categories: Category[];
  reloadProfile: () => Promise<void>;
  reloadCategories: () => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [rawProfile, setProfile] = useState<Profile | null>(null);
  // Categories are tagged with their owner so a previous user's list is never shown
  const [rawCats, setCategories] = useState<{ uid: string; list: Category[] } | null>(null);

  const reloadProfile = useCallback(
    () =>
      Promise.resolve(supabase.from("profiles").select("*").maybeSingle()).then(({ data }) =>
        setProfile((data as Profile) ?? null),
      ),
    [],
  );

  const reloadCategories = useCallback(
    () =>
      Promise.all([
        supabase.auth.getUser(),
        supabase.from("categories").select("id,name,type,sort").order("sort").order("created_at"),
      ]).then(([{ data: u }, { data }]) => {
        if (u.user) setCategories({ uid: u.user.id, list: (data as Category[]) ?? [] });
      }),
    [],
  );

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    reloadProfile();
    reloadCategories();
  }, [userId, reloadProfile, reloadCategories]);

  const profile = userId && rawProfile?.id === userId ? rawProfile : null;
  const categories = useMemo(
    () => (userId && rawCats?.uid === userId ? rawCats.list : []),
    [userId, rawCats],
  );

  // Apply the user's chosen accent colour app-wide
  useEffect(() => {
    document.documentElement.style.setProperty("--ac", profile?.accent ?? "#3D6A9E");
  }, [profile?.accent]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  return (
    <Ctx.Provider
      value={{ ready, session, profile, categories, reloadProfile, reloadCategories, signOut }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useAuth(): AuthState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}
