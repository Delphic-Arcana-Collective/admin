"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ActionBarMorePrimitive,
  ActionBarPrimitive,
  AuiIf,
  BranchPickerPrimitive,
  ErrorPrimitive,
  MessagePrimitive,
  groupPartByType,
  useAuiState,
  useMessageTiming,
  type ToolCallMessagePartProps,
} from "@assistant-ui/react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  MoreHorizontal,
  RefreshCw,
  Square,
  ThumbsDown,
  ThumbsUp,
  Volume2,
} from "lucide-react";
import { AgentHoverCard } from "@/components/agent/AgentHoverCard";
import { AgentMarkdownText } from "@/components/agent/AgentMarkdown";
import { useI18n } from "@/i18n";

const groupAssistantParts = groupPartByType({
  reasoning: ["group-chainOfThought", "group-reasoning"],
  source: ["group-chainOfThought", "group-source"],
  "tool-call": ["group-chainOfThought", "group-tool"],
  "standalone-tool-call": [],
});

function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

function formatToolDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function TraceMarker({
  live,
  open,
}: {
  live: boolean;
  open?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      data-open={open ? "true" : "false"}
      className={`agent-reasoning-trigger-mark inline-block shrink-0 transition-transform ${
        live ? "text-accent" : "text-gray-400/50"
      }`}
    >
      &gt;
    </span>
  );
}

function AgentTraceLine({
  live,
  label,
  detail,
  meta,
}: {
  live: boolean;
  label: string;
  detail?: string;
  meta?: string;
}) {
  return (
    <div className="agent-reasoning-trigger my-1 flex items-baseline gap-2 font-mono text-[12px] [font-variant-ligatures:none]">
      <TraceMarker live={live} />
      <span className="min-w-0 flex-1 truncate text-gray-500">
        {live ? (
          <span className="shimmer motion-reduce:animate-none">
            {label}
            {detail ? ` ${detail}` : null}
          </span>
        ) : (
          <>
            {label}
            {detail ? ` ${detail}` : null}
          </>
        )}
      </span>
      {meta ? (
        <span className="shrink-0 text-gray-400/50">{meta}</span>
      ) : null}
    </div>
  );
}

function useToolDuration(isRunning: boolean): number | null {
  const startTimeRef = useRef<number | null>(null);
  const [duration, setDuration] = useState<number | null>(null);

  useEffect(() => {
    if (isRunning && startTimeRef.current === null) {
      startTimeRef.current = Date.now();
      setDuration(null);
    } else if (!isRunning && startTimeRef.current !== null) {
      setDuration(Date.now() - startTimeRef.current);
      startTimeRef.current = null;
    }
  }, [isRunning]);

  return duration;
}

function AgentToolCall({ toolName, status }: ToolCallMessagePartProps) {
  const { t } = useI18n();
  const isRunning = status?.type === "running";
  const duration = useToolDuration(isRunning);

  return (
    <AgentTraceLine
      live={isRunning}
      label={isRunning ? t("agent.toolRunning") : t("agent.toolRan")}
      detail={toolName}
      {...(duration !== null ? { meta: formatToolDuration(duration) } : {})}
    />
  );
}

function AgentReasoningGroup({
  running,
  children,
}: {
  running: boolean;
  children: ReactNode;
}) {
  const { t } = useI18n();
  const [userOpen, setUserOpen] = useState<boolean | null>(null);
  const open = userOpen ?? running;
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const label = running ? t("agent.thinking") : t("agent.reasoning");

  useEffect(() => {
    if (!running || !open) return;
    const scrollEl = scrollRef.current;
    const contentEl = contentRef.current;
    if (!scrollEl || !contentEl) return;

    let pinned = true;
    let lastScrollTop = scrollEl.scrollTop;
    let lastScrollHeight = scrollEl.scrollHeight;
    const isAtBottom = () =>
      Math.abs(
        scrollEl.scrollHeight - scrollEl.scrollTop - scrollEl.clientHeight,
      ) <= 1 || scrollEl.scrollHeight <= scrollEl.clientHeight;

    const pin = () => {
      if (!pinned) return;
      scrollEl.scrollTop = scrollEl.scrollHeight;
    };
    const onScroll = () => {
      if (isAtBottom()) {
        pinned = true;
      } else if (
        scrollEl.scrollTop < lastScrollTop &&
        scrollEl.scrollHeight === lastScrollHeight
      ) {
        pinned = false;
      }
      lastScrollTop = scrollEl.scrollTop;
      lastScrollHeight = scrollEl.scrollHeight;
    };

    pin();
    scrollEl.addEventListener("scroll", onScroll);
    const observer = new ResizeObserver(pin);
    observer.observe(contentEl);
    return () => {
      scrollEl.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, [running, open]);

  return (
    <div className="my-1 mb-3">
      <button
        type="button"
        onClick={() => setUserOpen((value) => !(value ?? running))}
        className="agent-reasoning-trigger group/trigger my-1 flex max-w-full items-baseline gap-2 text-left font-mono text-[12px] outline-none [font-variant-ligatures:none] focus-visible:underline"
        aria-expanded={open}
      >
        <TraceMarker live={running} open={open} />
        <span className="agent-reasoning-trigger-label min-w-0 truncate text-gray-500 transition-colors group-hover/trigger:text-gray-900">
          {running ? (
            <span className="shimmer motion-reduce:animate-none">{label}</span>
          ) : (
            label
          )}
        </span>
      </button>
      <div
        className="agent-reasoning-panel"
        data-open={open ? "true" : "false"}
      >
        <div className="overflow-hidden">
          <div className="relative overflow-hidden text-sm text-gray-500">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-10 h-8 bg-[linear-gradient(to_bottom,#ffffff,transparent)]"
            />
            <div
              ref={scrollRef}
              className="agent-reasoning-text ms-[5px] max-h-64 overflow-y-auto border-s border-black/10 ps-4 pt-2 pb-2 leading-relaxed"
            >
              <div ref={contentRef} className="space-y-4">
                {children}
              </div>
            </div>
            {running ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-8 bg-[linear-gradient(to_top,#ffffff,transparent)]"
              />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function AgentToolGroup({
  running,
  count,
  children,
}: {
  running: boolean;
  count: number;
  children: ReactNode;
}) {
  const { t } = useI18n();
  const [userOpen, setUserOpen] = useState<boolean | null>(null);
  const open = userOpen ?? running;

  return (
    <div className="my-1">
      <button
        type="button"
        onClick={() => setUserOpen((value) => !(value ?? running))}
        className="agent-reasoning-trigger group/trigger my-1 flex max-w-full items-baseline gap-2 text-left font-mono text-[12px] outline-none [font-variant-ligatures:none] focus-visible:underline"
        aria-expanded={open}
      >
        <TraceMarker live={running} open={open} />
        <span className="min-w-0 truncate text-gray-500 transition-colors group-hover/trigger:text-gray-900">
          {running ? (
            <span className="shimmer motion-reduce:animate-none">
              {t("agent.toolRunning")} {t("agent.toolsCount", { count })}
            </span>
          ) : (
            <>
              {t("agent.toolRan")} {t("agent.toolsCount", { count })}
            </>
          )}
        </span>
      </button>
      <div className="agent-reasoning-panel" data-open={open ? "true" : "false"}>
        <div className="overflow-hidden">
          <div className="ms-[5px] border-s border-black/10 ps-4">{children}</div>
        </div>
      </div>
    </div>
  );
}

function AgentReasoningText() {
  const text = useAuiState((state) =>
    state.part.type === "reasoning" ? state.part.text : "",
  );
  const redacted = useAuiState(
    (state) =>
      state.part.type === "reasoning" && state.part.unstable_redacted === true,
  );
  const { t } = useI18n();

  if (redacted) return null;
  if (!text.trim()) return <>{t("agent.thinkingPlaceholder")}</>;
  return <AgentMarkdownText />;
}

export function AgentBranchPicker({ className }: { className?: string }) {
  const { t } = useI18n();

  return (
    <BranchPickerPrimitive.Root
      hideWhenSingleBranch
      className={`inline-flex items-center font-mono text-[12px] tabular-nums text-gray-500 ${className ?? ""}`}
    >
      <BranchPickerPrimitive.Previous
        aria-label={t("agent.previousVersion")}
        className="p-1 text-gray-500 transition-colors hover:text-gray-900 disabled:opacity-40"
      >
        <ChevronLeft className="size-4" strokeWidth={2} />
      </BranchPickerPrimitive.Previous>
      <span>
        <BranchPickerPrimitive.Number /> / <BranchPickerPrimitive.Count />
      </span>
      <BranchPickerPrimitive.Next
        aria-label={t("agent.nextVersion")}
        className="p-1 text-gray-500 transition-colors hover:text-gray-900 disabled:opacity-40"
      >
        <ChevronRight className="size-4" strokeWidth={2} />
      </BranchPickerPrimitive.Next>
    </BranchPickerPrimitive.Root>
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
      side="bottom"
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

  return (
    <ActionBarPrimitive.Root
      hideWhenRunning
      autohide="not-last"
      className="aui-assistant-action-bar flex items-center gap-1.5 text-gray-500"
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
      <AuiIf
        condition={(state) =>
          state.thread.capabilities.speech && state.message.speech == null
        }
      >
        <ActionBarPrimitive.Speak
          aria-label={t("agent.readAloud")}
          className="p-1 text-gray-500 transition-colors hover:text-gray-900 disabled:opacity-40"
        >
          <Volume2 className="size-4" strokeWidth={2} />
        </ActionBarPrimitive.Speak>
      </AuiIf>
      <AuiIf condition={(state) => state.message.speech != null}>
        <ActionBarPrimitive.StopSpeaking
          aria-label={t("agent.stopReading")}
          className="p-1 text-gray-900 transition-colors hover:text-gray-900 disabled:opacity-40"
        >
          <Square className="size-3.5 fill-current" strokeWidth={2} />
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
          className="z-50 min-w-28 overflow-hidden rounded-[10px] border border-black/10 bg-white p-1 text-sm shadow-sm"
        >
          <ActionBarPrimitive.ExportMarkdown asChild>
            <ActionBarMorePrimitive.Item className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-[13px] outline-none hover:bg-gray-100">
              <Download className="size-3.5" strokeWidth={2} />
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
  const { t } = useI18n();

  return (
    <MessagePrimitive.Root className="aui-assistant-message relative mx-auto w-full max-w-(--thread-max-width)">
      <div className="text-[15px] leading-relaxed wrap-break-word text-gray-800">
        <MessagePrimitive.GroupedParts groupBy={groupAssistantParts}>
          {({ part, children }) => {
            switch (part.type) {
              case "group-chainOfThought":
                return <div>{children}</div>;
              case "group-tool": {
                if (part.indices.length === 1) return <>{children}</>;
                return (
                  <AgentToolGroup
                    running={part.status.type === "running"}
                    count={part.indices.length}
                  >
                    {children}
                  </AgentToolGroup>
                );
              }
              case "group-reasoning":
                return (
                  <AgentReasoningGroup
                    running={part.status.type === "running"}
                  >
                    {children}
                  </AgentReasoningGroup>
                );
              case "group-source":
                return null;
              case "text":
                return part.text === "" && part.status?.type === "running" ? (
                  <AgentTraceLine live label={t("agent.thinking")} />
                ) : (
                  <AgentMarkdownText />
                );
              case "reasoning":
                return <AgentReasoningText />;
              case "source":
                return null;
              case "tool-call":
                return part.toolUI ?? <AgentToolCall {...part} />;
              case "image":
                return (
                  <div className="py-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={part.image}
                      alt=""
                      className="max-h-56 max-w-full rounded-xs object-contain"
                    />
                  </div>
                );
              case "file":
                return (
                  <div className="py-1 text-[13px] text-gray-600">
                    {part.filename ?? t("agent.fileAttachment")}
                  </div>
                );
              case "indicator":
                return <AgentTraceLine live label={t("agent.thinking")} />;
              default:
                return null;
            }
          }}
        </MessagePrimitive.GroupedParts>
        <MessagePrimitive.Error>
          <ErrorPrimitive.Root className="mt-2 border-s-2 border-red-600/60 ps-3 text-[13px] text-red-600">
            <ErrorPrimitive.Message className="line-clamp-2" />
          </ErrorPrimitive.Root>
        </MessagePrimitive.Error>
      </div>
      <div className="mt-2 flex items-center gap-1.5 empty:hidden">
        <AgentBranchPicker />
        <AssistantMessageActionBar />
      </div>
    </MessagePrimitive.Root>
  );
}
