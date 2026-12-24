"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ActionBarMorePrimitive,
  ActionBarPrimitive,
  AuiIf,
  ErrorPrimitive,
  MessagePartPrimitive,
  MessagePrimitive,
  useAuiState,
  useMessageTiming,
  type EmptyMessagePartProps,
  type ReasoningMessagePartProps,
} from "@assistant-ui/react";
import { MarkdownTextPrimitive } from "@assistant-ui/react-markdown";
import {
  Check,
  Copy,
  Download,
  MoreHorizontal,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
  Volume2,
} from "lucide-react";
import remarkGfm from "remark-gfm";
import { AgentHoverCard } from "@/components/agent/AgentHoverCard";
import { useI18n } from "@/i18n";

const MARKDOWN_PLUGINS = [remarkGfm];

function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

function AgentMarkdownText() {
  return (
    <div className="aui-md text-[15px] leading-relaxed text-gray-800 [&_p]:my-3 [&_p]:leading-relaxed [&_p:first-child]:mt-0 [&_p:last-child]:mb-0">
      <MarkdownTextPrimitive remarkPlugins={MARKDOWN_PLUGINS} />
      <MessagePartPrimitive.InProgress>
        <span className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[0.15em] animate-pulse bg-gray-400 align-baseline motion-reduce:animate-none" />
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

  const label = inProgress ? t("agent.thinking") : t("agent.reasoning");

  return (
    <div className="mb-2">
      {inProgress ? (
        <div className="agent-reasoning-trigger my-1 flex items-baseline gap-2 font-mono text-[12px] [font-variant-ligatures:none]">
          <span
            aria-hidden="true"
            className="inline-block shrink-0 text-blue-500 transition-transform"
          >
            &gt;
          </span>
          <span className="min-w-0 flex-1 truncate text-gray-500">
            <span className="agent-reasoning-trigger-label shimmer motion-reduce:animate-none">
              {label}
            </span>
          </span>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="agent-reasoning-trigger group/trigger my-1 flex max-w-full items-baseline gap-2 text-left font-mono text-[12px] outline-none [font-variant-ligatures:none] focus-visible:underline"
          aria-expanded={open}
        >
          <span
            aria-hidden="true"
            className={`inline-block shrink-0 text-gray-400/50 transition-transform ${
              open ? "rotate-90" : ""
            }`}
          >
            &gt;
          </span>
          <span className="agent-reasoning-trigger-label min-w-0 truncate text-gray-500 transition-colors group-hover/trigger:text-gray-900">
            {label}
          </span>
        </button>
      )}
      {open ? (
        <div className="agent-reasoning-text mt-1 max-h-56 overflow-y-auto ps-4 font-mono text-[12px] leading-relaxed whitespace-pre-wrap text-gray-600">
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
    <div className="agent-reasoning-trigger my-1 flex items-baseline gap-2 font-mono text-[12px] [font-variant-ligatures:none]">
      <span
        aria-hidden="true"
        className="inline-block shrink-0 text-blue-500 transition-transform"
      >
        &gt;
      </span>
      <span className="min-w-0 flex-1 truncate text-gray-500">
        <span className="agent-reasoning-trigger-label shimmer motion-reduce:animate-none">
          {t("agent.thinking")}
        </span>
      </span>
    </div>
  );
}

function AgentCopyButton() {
  const { t } = useI18n();
  const isCopied = useAuiState((state) => state.message.isCopied);

  return (
    <ActionBarPrimitive.Copy
      aria-label={t("agent.copyResponse")}
      className="p-1 text-gray-500 transition-colors hover:text-gray-900 disabled:opacity-40"
    >
      {isCopied ? (
        <Check className="size-4" strokeWidth={2} />
      ) : (
        <Copy className="size-4" strokeWidth={2} />
      )}
    </ActionBarPrimitive.Copy>
  );
}

function AgentMessageTiming() {
  const { t } = useI18n();
  const timing = useMessageTiming();

  if (timing?.totalStreamTime == null) return null;

  const rows = [
    timing.firstTokenTime != null
      ? {
          label: t("agent.timingFirstToken"),
          value: formatDuration(timing.firstTokenTime),
        }
      : null,
    {
      label: t("agent.timingTotal"),
      value: formatDuration(timing.totalStreamTime),
    },
    timing.tokensPerSecond != null
      ? {
          label: t("agent.timingSpeed"),
          value: `${timing.tokensPerSecond.toFixed(1)} tok/s`,
        }
      : null,
    {
      label: t("agent.timingChunks"),
      value: String(timing.totalChunks),
    },
  ].filter((row): row is { label: string; value: string } => row != null);

  return (
    <AgentHoverCard
      side="top"
      align="start"
      className="rounded-[10px] border border-black/10 bg-white px-3 py-2 text-xs shadow-sm"
      trigger={
        <span
          tabIndex={0}
          aria-label={t("agent.messageTiming")}
          className="ms-1 flex cursor-default items-center p-1 font-mono text-[12px] tabular-nums text-gray-500 outline-none transition-colors hover:bg-transparent hover:text-gray-900 focus-visible:text-gray-900"
        >
          {formatDuration(timing.totalStreamTime)}
        </span>
      }
    >
      <div className="grid min-w-[8.75rem] gap-1.5">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-4"
          >
            <span className="text-gray-500">{row.label}</span>
            <span className="font-mono tabular-nums text-gray-900">
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </AgentHoverCard>
  );
}

function AssistantMessageActionBar() {
  const { t } = useI18n();
  const isSpeaking = useAuiState((state) => state.message.speech != null);

  return (
    <ActionBarPrimitive.Root
      hideWhenRunning
      autohide="not-last"
      className="aui-assistant-action-bar mt-1.5 flex items-center gap-1 text-gray-500"
    >
      <AgentCopyButton />
      <ActionBarPrimitive.FeedbackPositive
        aria-label={t("agent.helpfulResponse")}
        className="p-1 text-gray-500 transition-colors hover:text-gray-900 disabled:opacity-40 data-[submitted=true]:text-gray-900"
      >
        <ThumbsUp className="size-4" strokeWidth={2} />
      </ActionBarPrimitive.FeedbackPositive>
      <ActionBarPrimitive.FeedbackNegative
        aria-label={t("agent.unhelpfulResponse")}
        className="p-1 text-gray-500 transition-colors hover:text-gray-900 disabled:opacity-40 data-[submitted=true]:text-gray-900"
      >
        <ThumbsDown className="size-4" strokeWidth={2} />
      </ActionBarPrimitive.FeedbackNegative>
      <AuiIf condition={() => !isSpeaking}>
        <ActionBarPrimitive.Speak
          aria-label={t("agent.readAloud")}
          className="p-1 text-gray-500 transition-colors hover:text-gray-900 disabled:opacity-40"
        >
          <Volume2 className="size-4" strokeWidth={2} />
        </ActionBarPrimitive.Speak>
      </AuiIf>
      <AuiIf condition={() => isSpeaking}>
        <ActionBarPrimitive.StopSpeaking
          aria-label={t("agent.stopReading")}
          className="p-1 text-gray-500 transition-colors hover:text-gray-900 disabled:opacity-40"
        >
          <Volume2 className="size-4" strokeWidth={2} />
        </ActionBarPrimitive.StopSpeaking>
      </AuiIf>
      <ActionBarPrimitive.Reload
        aria-label={t("agent.regenerateResponse")}
        className="p-1 text-gray-500 transition-colors hover:text-gray-900 disabled:opacity-40"
      >
        <RefreshCw className="size-4" strokeWidth={2} />
      </ActionBarPrimitive.Reload>
      <ActionBarMorePrimitive.Root>
        <ActionBarMorePrimitive.Trigger
          aria-label={t("agent.moreActions")}
          className="p-1 text-gray-500 transition-colors hover:text-gray-900 data-[state=open]:text-gray-900"
        >
          <MoreHorizontal className="size-4" strokeWidth={2} />
        </ActionBarMorePrimitive.Trigger>
        <ActionBarMorePrimitive.Content
          side="bottom"
          align="start"
          sideOffset={6}
          className="z-50 min-w-[8rem] overflow-hidden rounded-xl border border-black/10 bg-white p-1.5 text-sm shadow-sm"
        >
          <ActionBarPrimitive.ExportMarkdown asChild>
            <ActionBarMorePrimitive.Item className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 outline-none hover:bg-gray-100">
              <Download className="size-4" strokeWidth={2} />
              {t("agent.exportMarkdown")}
            </ActionBarMorePrimitive.Item>
          </ActionBarPrimitive.ExportMarkdown>
        </ActionBarMorePrimitive.Content>
      </ActionBarMorePrimitive.Root>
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
    <MessagePrimitive.Root className="aui-assistant-message relative mx-auto w-full max-w-(--thread-max-width)">
      <div className="text-[15px] leading-relaxed wrap-break-word text-gray-800">
        <MessagePrimitive.Parts components={assistantMessageComponents} />
      </div>
      <MessagePrimitive.Error>
        <ErrorPrimitive.Root className="mt-2 max-w-full rounded-xs bg-red-50 px-3 py-2 text-sm text-red-600">
          <ErrorPrimitive.Message />
        </ErrorPrimitive.Root>
      </MessagePrimitive.Error>
      <AssistantMessageActionBar />
    </MessagePrimitive.Root>
  );
}