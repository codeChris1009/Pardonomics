"use client";

import { createContext, type ReactNode, useContext } from "react";
import type { Lang } from "@/lib/i18n";

const LangContext = createContext<Lang>("zh");

/** Gives client components the page language; server components take a `lang` prop instead. */
export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <LangContext value={lang}>{children}</LangContext>;
}

export function useLang(): Lang {
  return useContext(LangContext);
}
