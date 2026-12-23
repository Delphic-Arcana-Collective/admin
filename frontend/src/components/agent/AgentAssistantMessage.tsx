"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ActionBarPrimitive,
  ErrorPrimitive,
  MessagePartPrimitive,
  MessagePrimitive,
  useAuiState,
  useMessageTiming,
  type EmptyMessagePartProps,
  type ReasoningMessagePartProps,
} from "@assistant-ui/react";
import { MarkdownTextPrimitive } from "@assistant-ui/react-markdown";
import { Check, ChevronRight, Copy, Loader2 } from "lucide-react";
import remarkGfm from "remark-gfm";
import { useI18n } from "@/i18n";

const MARKDOWN_PLUGINS = [remarkGfm];

function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

function AgentMarkdownText() {
  return (
    <div className="aui-md text-sm leading-relaxed text-gray-800 [&_p]:my-1 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0">
      <MarkdownTextPrimitive remarkPlugins={MARKDOWN_PLUGINS} />
      <MessagePartPrimitive.InProgress>
        <span className="ml-0.5 inline-block text-gray-400">●</span>
      </MessagePartPrimitive.InProgress>
    </div>
  );
}

function AgentReasoningPart({ text, status }: ReasoningMessagePartProps) {
  const { t } = useI18n();
  const inProgress = status.type === "running";
  const [open, setOpen] = useState(inProgress);

  useEffect(() => {
    if (inProgress) setOpen(true);
  }, [inProgress]);

  if (!text.trim() && !inProgress) return null;

  return (
    <div className="mb-2">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center gap-1.5 rounded-[8px] px-1 py-1 text-left text-[13px] text-gray-500 transition-colors hover:bg-black/[0.03] hover:text-gray-800"
        aria-expanded={open}
      >
        <ChevronRight
          className={`size-3.5 shrink-0 transition-transform ${open ? "rotate-90" : ""}`}
          strokeWidth={2}
        />
        <span className="font-medium">
          {inProgress ? t("agent.thinking") : t("agent.reasoning")}
        </span>
        {inProgress ? (
          <Loader2 className="size-3.5 animate-spin text-gray-400 motion-reduce:animate-none" />
        ) : null}
      </button>
      {open ? (
        <div className="mt-1 max-h-56 overflow-y-auto rounded-[8px] border border-black/10 bg-black/[0.02] px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap text-gray-600">
          {text.trim() || t("agent.thinkingPlaceholder")}
        </div>
      ) : null}
    </div>
  );
}

function AgentAssistantEmpty({ status }: EmptyMessagePartProps) {
  const { t } = useI18n();

  if (status.type !== "running") return null;

  return (
    <div className="flex items-center gap-2 text-sm text-gray-500">
      <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
      <span>{t("agent.thinking")}</span>
    </div>
  );
}

function AgentCopyButton() {
  const { t } = useI18n();
  const isCopied = useAuiState((state) => state.message.isCopied);

  return (
    <ActionBarPrimitive.Copy
      aria-label={t("agent.copyResponse")}
      className="grid size-7 place-items-center rounded-[8px] text-gray-500 transition-colors hover:bg-black/[0.04] hover:text-gray-800 disabled:opacity-40"
    >
      {isCopied ? (
        <Check className="size-3.5" strokeWidth={2} />
      ) : (
        <Copy className="size-3.5" strokeWidth={2} />
      )}
    </ActionBarPrimitive.Copy>
  );
}

function AgentMessageTiming() {
  const { t } = useI18n();
  const timing = useMessageTiming();
  const [open, setOpen] = useState(false);

  if (!timing) return null;

  const rows = [
    timing.firstTokenTime != null
      ? {
          label: t("agent.timingFirstToken"),
          value: formatDuration(timing.firstTokenTime),
        }
      : null,
    timing.totalStreamTime != null
      ? {
          label: t("agent.timingTotal"),
          value: formatDuration(timing.totalStreamTime),
        }
      : null,
    timing.tokensPerSecond != null
      ? {
          label: t("agent.timingSpeed"),
          value: `${timing.tokensPerSecond.toFixed(1)} tok/s`,
        }
      : null,
    timing.tokenCount != null
      ? {
          label: t("agent.timingTokens"),
          value: String(timing.tokenCount),
        }
      : null,
  ].filter((row): row is { label: string; value: string } => row != null);

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={t("agent.messageTiming")}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="rounded-[8px] px-2 py-1 text-xs text-gray-500 transition-colors hover:bg-black/[0.04] hover:text-gray-800"
      >
        {timing.totalStreamTime != null
          ? formatDuration(timing.totalStreamTime)
          : t("agent.messageTiming")}
      </button>
      {open ? (
        <div className="absolute bottom-full left-0 z-10 mb-2 min-w-[11rem] rounded-[8px] border border-black/10 bg-white p-3 text-xs shadow-sm">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-4 py-0.5 text-gray-600"
            >
              <span>{row.label}</span>
              <span className="font-medium text-gray-900">{row.value}</span>
            </div>
          ))}
          <div className="flex items-center justify-between gap-4 py-0.5 text-gray-600">
            <span>{t("agent.timingChunks")}</span>
            <span className="font-medium text-gray-900">{timing.totalChunks}</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function AssistantMessageActionBar() {
  return (
    <ActionBarPrimitive.Root
      hideWhenRunning
      autohide="never"
      className="aui-assistant-action-bar mt-1.5 flex items-center gap-1 text-gray-500"
    >
      <AgentCopyButton />
      <AgentMessageTiming />
    </ActionBarPrimitive.Root>
  );
}

export function AgentAssistantMessage() {
  const assistantMessageComponents = useMemo(
    () => ({
      Text: AgentMarkdownText,
      Reasoning: AgentReasoningPart,
      Empty: AgentAssistantEmpty,
    }),
    [],
  );

  return (
    <MessagePrimitive.Root className="aui-assistant-message relative max-w-[min(85%,44rem)]">
      <div className="text-sm leading-relaxed text-gray-800">
        <MessagePrimitive.Parts components={assistantMessageComponents} />
      </div>
      <ErrorPrimitive.Root className="mt-2 max-w-full rounded-xs bg-red-50 px-3 py-2 text-sm text-red-600">
        <ErrorPrimitive.Message />
      </ErrorPrimitive.Root>
      <AssistantMessageActionBar />
    </MessagePrimitive.Root>
  );
}