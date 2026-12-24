"use client";

import { Fragment, useLayoutEffect, useRef, useState } from "react";
import { useI18n, type Locale } from "@/i18n";

const languages: { locale: Locale; label: string }[] = [
  { locale: "ja", label: "日本語" },
  { locale: "en", label: "English" },
  { locale: "zh-CN", label: "中文" },
];

export function LanguageSwitcher() {
  const { locale, setLocale, t } = useI18n();
  const groupRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<Partial<Record<Locale, HTMLButtonElement | null>>>(
    {},
  );
  const [underline, setUnderline] = useState({ left: 0, width: 0 });

  useLayoutEffect(() => {
    const updateUnderline = () => {
      const group = groupRef.current;
      const button = buttonRefs.current[locale];
      if (!group || !button) return;
      const groupRect = group.getBoundingClientRect();
      const buttonRect = button.getBoundingClientRect();
      setUnderline({
        left: buttonRect.left - groupRect.left,
        width: buttonRect.width,
      });
    };

    updateUnderline();
    window.addEventListener("resize", updateUnderline);
    let cancelled = false;
    void document.fonts?.ready.then(() => {
      if (!cancelled) updateUnderline();
    });
    return () => {
      cancelled = true;
      window.removeEventListener("resize", updateUnderline);
    };
  }, [locale]);

  return (
    <div
      ref={groupRef}
      className="relative inline-flex min-w-0 max-w-full cursor-pointer select-none"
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
                ref={(node) => {
                  buttonRefs.current[code] = node;
                }}
                className={`relative shrink-0 cursor-pointer whitespace-nowrap text-center text-[11px] leading-6 transition-colors duration-300 sm:text-xs ${
                  isActive
                    ? "text-gray-900"
                    : "text-gray-400 hover:text-gray-700"
                }`}
                aria-pressed={isActive}
                onClick={() => {
                  if (code !== locale) setLocale(code);
                }}
              >
                {label}
              </button>
              {idx < languages.length - 1 ? (
                <div className="mx-0.5 shrink-0 select-none text-[11px] text-gray-400 sm:mx-1 sm:text-xs">
                  |
                </div>
              ) : null}
            </Fragment>
          );
        })}
      </div>
      <span
        className="absolute bottom-0 h-px bg-gray-900 ease-in-out"
        style={{
          left: underline.left,
          width: underline.width,
          transition: "left 0.3s, width 0.3s",
        }}
      />
    </div>
  );
}
