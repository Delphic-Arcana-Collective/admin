"use client";

import "@assistant-ui/react-markdown/styles/dot.css";

import {
  MarkdownTextPrimitive,
  memoizeMarkdownComponents,
  useIsMarkdownCodeBlock,
} from "@assistant-ui/react-markdown";
import { Check, Copy } from "lucide-react";
import {
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import remarkGfm from "remark-gfm";
import { useI18n } from "@/i18n";

const MARKDOWN_PLUGINS = [remarkGfm];

function useCopiedFlag() {
  const [copied, setCopied] = useState(false);

  const copy = async (value: string) => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return { copied, copy };
}

function AgentCodeBlock({
  language,
  code,
  children,
}: {
  language?: string;
  code: string;
  children: ReactNode;
}) {
  const { t } = useI18n();
  const { copied, copy } = useCopiedFlag();

  return (
    <figure className="my-3 rounded-[6px] border border-black/10">
      <div className="flex h-9 items-center justify-between rounded-t-[6px] border-b border-black/10 bg-black/[0.025] px-3">
        <span className="font-mono text-[11px] text-gray-500 [font-variant-ligatures:none]">
          {language || t("agent.code")}
        </span>
        <button
          type="button"
          onClick={() => void copy(code)}
          aria-label={t("agent.copyCode")}
          className="grid size-6 place-items-center rounded-[8px] text-gray-500 transition-colors hover:text-gray-900"
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
        </button>
      </div>
      <div className="overflow-x-auto [&_pre]:m-0 [&_pre]:overflow-visible [&_pre]:rounded-none [&_pre]:border-0 [&_pre]:bg-transparent [&_pre]:px-3.5 [&_pre]:py-0 [&_pre]:text-[12.5px]">
        {children}
      </div>
    </figure>
  );
}

function MarkdownTable({
  className,
  children,
  ...props
}: ComponentProps<"table">) {
  const { t } = useI18n();
  const ref = useRef<HTMLTableElement>(null);
  const { copied, copy } = useCopiedFlag();

  const copyTable = () => {
    const table = ref.current;
    if (!table) return;

    const rows = [...table.querySelectorAll("tr")].map((row) =>
      [...row.querySelectorAll("th, td")].map((cell) =>
        (cell.textContent ?? "")
          .replace(/\s+/g, " ")
          .trim()
          .replace(/[\\|]/g, "\\$&"),
      ),
    );
    if (rows.length === 0) return;

    const width = Math.max(...rows.map((row) => row.length));
    const pad = (row: string[]) =>
      `| ${Array.from({ length: width }, (_, i) => row[i] ?? "").join(" | ")} |`;
    const [header, ...body] = rows;
    void copy(
      [
        pad(header ?? []),
        `| ${Array.from({ length: width }, () => "---").join(" | ")} |`,
        ...body.map(pad),
      ].join("\n"),
    );
  };

  return (
    <figure className="my-3 rounded-[6px] border border-black/10">
      <div className="flex h-9 items-center justify-between rounded-t-[6px] border-b border-black/10 bg-black/[0.025] px-3">
        <span className="font-mono text-[11px] text-gray-500 [font-variant-ligatures:none]">
          table
        </span>
        <button
          type="button"
          onClick={copyTable}
          aria-label={t("agent.copyTable")}
          className="grid size-6 place-items-center rounded-[8px] text-gray-500 transition-colors hover:text-gray-900"
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
        </button>
      </div>
      <div className="overflow-x-auto">
        <table
          ref={ref}
          className={`aui-md-table w-full border-separate border-spacing-0 text-[13px] ${className ?? ""}`}
          {...props}
        >
          {children}
        </table>
      </div>
    </figure>
  );
}

const markdownComponents = memoizeMarkdownComponents({
  SyntaxHighlighter: ({ language, code }) => (
    <AgentCodeBlock language={language} code={code}>
      <pre>
        <code>{code.trim()}</code>
      </pre>
    </AgentCodeBlock>
  ),
  CodeHeader: () => null,
  h1: ({ className, ...props }) => (
    <h1
      className={`aui-md-h1 mt-5 mb-2 scroll-m-20 text-xl font-semibold first:mt-0 last:mb-0 ${className ?? ""}`}
      {...props}
    />
  ),
  h2: ({ className, ...props }) => (
    <h2
      className={`aui-md-h2 mt-5 mb-2 scroll-m-20 text-lg font-semibold first:mt-0 last:mb-0 ${className ?? ""}`}
      {...props}
    />
  ),
  h3: ({ className, ...props }) => (
    <h3
      className={`aui-md-h3 mt-4 mb-1.5 scroll-m-20 text-base font-semibold first:mt-0 last:mb-0 ${className ?? ""}`}
      {...props}
    />
  ),
  h4: ({ className, ...props }) => (
    <h4
      className={`aui-md-h4 mt-3.5 mb-1 scroll-m-20 text-base font-medium first:mt-0 last:mb-0 ${className ?? ""}`}
      {...props}
    />
  ),
  h5: ({ className, ...props }) => (
    <h5
      className={`aui-md-h5 mt-3 mb-1 text-sm font-semibold first:mt-0 last:mb-0 ${className ?? ""}`}
      {...props}
    />
  ),
  h6: ({ className, ...props }) => (
    <h6
      className={`aui-md-h6 mt-3 mb-1 text-sm font-medium first:mt-0 last:mb-0 ${className ?? ""}`}
      {...props}
    />
  ),
  p: ({ className, ...props }) => (
    <p
      className={`aui-md-p my-3 leading-relaxed first:mt-0 last:mb-0 ${className ?? ""}`}
      {...props}
    />
  ),
  a: ({ className, ...props }) => (
    <a
      className={`aui-md-a text-gray-900 underline underline-offset-2 hover:text-gray-700 ${className ?? ""}`}
      {...props}
    />
  ),
  blockquote: ({ className, ...props }) => (
    <blockquote
      className={`aui-md-blockquote my-3 border-s-2 border-gray-400/30 ps-4 text-gray-500 ${className ?? ""}`}
      {...props}
    />
  ),
  ul: ({ className, ...props }) => (
    <ul
      className={`aui-md-ul my-3 ms-5 list-disc marker:text-gray-500 [&>li]:mt-1 ${className ?? ""}`}
      {...props}
    />
  ),
  ol: ({ className, ...props }) => (
    <ol
      className={`aui-md-ol my-3 ms-5 list-decimal marker:text-gray-500 [&>li]:mt-1 ${className ?? ""}`}
      {...props}
    />
  ),
  hr: ({ className, ...props }) => (
    <hr className={`aui-md-hr my-3 border-gray-400/20 ${className ?? ""}`} {...props} />
  ),
  table: ({ className, ...props }) => (
    <MarkdownTable className={className} {...props} />
  ),
  th: ({ className, ...props }) => (
    <th
      className={`aui-md-th border-b border-black/10 px-3 py-1.5 text-start font-medium [[align=center]]:text-center [[align=right]]:text-right ${className ?? ""}`}
      {...props}
    />
  ),
  td: ({ className, ...props }) => (
    <td
      className={`aui-md-td border-b border-black/10 px-3 py-1.5 text-start [[align=center]]:text-center [[align=right]]:text-right ${className ?? ""}`}
      {...props}
    />
  ),
  tr: ({ className, ...props }) => (
    <tr className={`aui-md-tr m-0 p-0 ${className ?? ""}`} {...props} />
  ),
  li: ({ className, ...props }) => (
    <li className={`aui-md-li leading-relaxed ${className ?? ""}`} {...props} />
  ),
  strong: ({ className, ...props }) => (
    <strong className={`aui-md-strong font-semibold ${className ?? ""}`} {...props} />
  ),
  sup: ({ className, ...props }) => (
    <sup
      className={`aui-md-sup [&>a]:text-xs [&>a]:no-underline ${className ?? ""}`}
      {...props}
    />
  ),
  pre: ({ className, ...props }) => (
    <pre
      className={`aui-md-pre overflow-x-auto rounded-t-none rounded-b-xl border border-t-0 border-black/10 bg-gray-50 p-3.5 text-[13px] leading-relaxed ${className ?? ""}`}
      {...props}
    />
  ),
  code: function Code({ className, ...props }) {
    const isCodeBlock = useIsMarkdownCodeBlock();
    return (
      <code
        className={`${
          isCodeBlock
            ? ""
            : "aui-md-inline-code rounded-md bg-gray-100 px-1.5 py-0.5 font-mono text-[0.85em]"
        } ${className ?? ""}`}
        {...props}
      />
    );
  },
});

export function AgentMarkdownText() {
  return (
    <MarkdownTextPrimitive
      remarkPlugins={MARKDOWN_PLUGINS}
      className="aui-md"
      components={markdownComponents}
      defer
    />
  );
}
