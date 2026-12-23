"use client";

import { Fragment } from "react";
import { useI18n, type Locale } from "@/i18n";

const ITEM_WIDTH = 20;

const languages: { locale: Locale; label: string }[] = [
  { locale: "ja", label: "JP" },
  { locale: "en", label: "EN" },
  { locale: "zh-CN", label: "ZH" },
];

export function LanguageSwitcher() {
  const { locale, setLocale, t } = useI18n();
  const selectedIndex = languages.findIndex((item) => item.locale === locale);

  return (
    <div
      className="relative inline-block cursor-pointer select-none"
      style={{
        width: ITEM_WIDTH * languages.length + (languages.length - 1),
      }}
      role="group"
      aria-label={t("header.languageSwitch")}
    >
      <div className="flex items-center">
        {languages.map(({ locale: code, label }, idx) => {
          const isActive = code === locale;
          return (
            <Fragment key={code}>
              <button
                type="button"
                className={`relative text-center text-xs transition-colors duration-300 ${
                  isActive ? "text-gray-900" : "text-gray-400"
                }`}
                style={{
                  width: ITEM_WIDTH,
                  lineHeight: "1.5rem",
                }}
                aria-pressed={isActive}
                onClick={() => {
                  if (code !== locale) setLocale(code);
                }}
              >
                {label}
              </button>
              {idx < languages.length - 1 ? (
                <div className="mx-1 select-none text-gray-400">|</div>
              ) : null}
            </Fragment>
          );
        })}
      </div>
      <span
        className="absolute bottom-0 h-[2px] bg-gray-900 ease-in-out"
        style={{
          left: Math.max(selectedIndex, 0) * (ITEM_WIDTH + 12),
          width: 16,
          transition: "left 0.3s",
        }}
      />
    </div>
  );
}
