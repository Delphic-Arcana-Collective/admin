"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import en from "@/i18n/en.json";
import ja from "@/i18n/ja.json";
import zhCN from "@/i18n/zh-CN.json";

export type Locale = "zh-CN" | "en" | "ja";

type MessageTree = Record<string, unknown>;

const LOCALE_STORAGE_KEY = "delphic-admin-locale";

const messagesByLocale: Record<Locale, MessageTree> = {
  "zh-CN": zhCN as MessageTree,
  en: en as MessageTree,
  ja: ja as MessageTree,
};

function isLocale(value: string | null): value is Locale {
  return value === "en" || value === "zh-CN" || value === "ja";
}

function readStoredLocale(): Locale {
  if (typeof window === "undefined") return "zh-CN";
  const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
  if (isLocale(stored)) return stored;
  return "zh-CN";
}

function lookupMessage(tree: MessageTree, key: string): string | undefined {
  const parts = key.split(".");
  let node: unknown = tree;
  for (const part of parts) {
    if (!node || typeof node !== "object" || !(part in node)) {
      return undefined;
    }
    node = (node as MessageTree)[part];
  }
  return typeof node === "string" ? node : undefined;
}

function interpolate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, name: string) =>
    vars[name] !== undefined ? String(vars[name]) : `{${name}}`,
  );
}

export interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  formatDateTime: (dateStr: string | null) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("zh-CN");

  useEffect(() => {
    setLocaleState(readStoredLocale());
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    document.documentElement.lang = next;
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      const primary = lookupMessage(messagesByLocale[locale], key);
      const fallback = lookupMessage(messagesByLocale.en, key);
      const resolved = primary ?? fallback ?? key;
      return interpolate(resolved, vars);
    },
    [locale],
  );

  const formatDateTime = useCallback(
    (dateStr: string | null) => {
      if (!dateStr) return "-";
      const date = new Date(dateStr);
      return date.toLocaleString(locale, {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
    },
    [locale],
  );

  const formatNumber = useCallback(
    (value: number, options?: Intl.NumberFormatOptions) =>
      value.toLocaleString(locale, options),
    [locale],
  );

  const value = useMemo(
    () => ({ locale, setLocale, t, formatDateTime, formatNumber }),
    [locale, setLocale, t, formatDateTime, formatNumber],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within I18nProvider");
  }
  return ctx;
}