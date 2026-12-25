"use client";

import { createContext, useContext, type ReactNode } from "react";
import { MESSAGES, type Lang, type Messages } from "@/lib/i18n";

const LangContext = createContext<Lang>("es");

/** El idioma lo decide el servidor (lib/i18n/server.ts); acá solo se comparte con los componentes de cliente. */
export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);
export const useT = (): Messages => MESSAGES[useContext(LangContext)];
