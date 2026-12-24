"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  ActionBarPrimitive,
  AuiIf,
  AttachmentPrimitive,
  ComposerPrimitive,
  MessagePartPrimitive,
  MessagePrimitive,
  ThreadListItemPrimitive,
  ThreadListPrimitive,
  ThreadPrimitive,
  useAuiState,
} from "@assistant-ui/react";
import { ArrowUp, Bot, ChevronDown, Mic, Pencil, Plus, Square, Trash2, X } from "lucide-react";
import { AgentAssistantMessage } from "@/components/agent/AgentAssistantMessage";
import { AgentHoverCard } from "@/components/agent/AgentHoverCard";
import {
  AgentRuntimeProvider,
  useAgentRunError,
} from "@/components/agent/AgentRuntimeProvider";
import { useI18n } from "@/i18n";

function useAttachmentPreviewUrl() {
  const file = useAuiState((state) => state.attachment.file);
  const content = useAuiState((state) => state.attachment.content);
  const imagePart = content?.find((part) => part.type === "image");
  const imageFromContent =
    imagePart && imagePart.type === "image" ? imagePart.image : undefined;
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (imageFromContent) {
      setPreviewUrl(imageFromContent);
      return;
    }
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file, imageFromContent]);

  return previewUrl;
}

function UserMessageAttachment() {
  const name = useAuiState((state) => state.attachment.name);
  const type = useAuiState((state) => state.attachment.type);
  const previewUrl = useAttachmentPreviewUrl();

  if (type !== "image" || !previewUrl) return null;

  return (
    <AttachmentPrimitive.Root className="aui-user-attachment-root">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={previewUrl}
        alt={name}
        className="mt-2 max-h-56 max-w-full rounded-xs object-contain"
      />
    </AttachmentPrimitive.Root>
  );
}

function UserMessage() {
  const { t } = useI18n();

  return (
    <MessagePrimitive.Root className="mx-auto grid w-full max-w-(--thread-max-width) auto-rows-auto grid-cols-[minmax(72px,1fr)_auto] content-start gap-y-2 px-2 [&:where(>*)]:col-start-2">
      <div className="relative col-start-2 min-w-0">
        <div className="peer rounded-[1rem] bg-gray-100 px-4 py-2 text-[15px] wrap-break-word text-gray-900">
          <MessagePrimitive.Attachments>
            {() => <UserMessageAttachment />}
          </MessagePrimitive.Attachments>
          <MessagePrimitive.Parts
            components={{
              Image: () => (
                <MessagePartPrimitive.Image className="mt-2 max-h-56 max-w-full rounded-xs object-contain" />
              ),
            }}
          />
        </div>
        <div className="absolute start-0 top-1/2 -translate-x-full -translate-y-1/2 pe-2 peer-empty:hidden">
          <ActionBarPrimitive.Root
            hideWhenRunning
            autohide="not-last"
            className="flex flex-col items-end"
          >
            <ActionBarPrimitive.Edit
              aria-label={t("agent.editMessage")}
              className="p-1 text-gray-500 transition-colors hover:text-gray-900 disabled:opacity-40"
            >
              <Pencil className="size-4" strokeWidth={2} />
            </ActionBarPrimitive.Edit>
          </ActionBarPrimitive.Root>
        </div>
      </div>
    </MessagePrimitive.Root>
  );
}

function EditComposer() {
  const { t } = useI18n();

  return (
    <MessagePrimitive.Root className="mx-auto flex w-full max-w-(--thread-max-width) flex-col px-2">
      <ComposerPrimitive.Root className="ms-auto flex w-full max-w-[85%] flex-col rounded-[1rem] border border-black/10 bg-gray-50">
        <ComposerPrimitive.Input
          autoFocus
          className="min-h-14 w-full resize-none bg-transparent px-4 pt-3 pb-1 text-base text-gray-900 outline-none"
        />
        <div className="mx-2.5 mb-2.5 flex items-center gap-1.5 self-end">
          <ComposerPrimitive.Cancel className="h-8 rounded-[8px] px-3 text-sm text-gray-600 hover:bg-gray-100">
            {t("agent.cancelEdit")}
          </ComposerPrimitive.Cancel>
          <ComposerPrimitive.Send className="h-8 rounded-[8px] bg-gray-900 px-3 text-sm text-white">
            {t("agent.updateMessage")}
          </ComposerPrimitive.Send>
        </div>
      </ComposerPrimitive.Root>
    </MessagePrimitive.Root>
  );
}

function ThreadListItem() {
  const { t } = useI18n();

  return (
    <ThreadListItemPrimitive.Root className="group flex items-center rounded-xs text-sm text-gray-700 data-[active]:bg-gray-100 hover:bg-gray-100">
      <ThreadListItemPrimitive.Trigger className="min-w-0 flex-1 truncate px-2.5 py-2 text-left outline-none">
        <ThreadListItemPrimitive.Title fallback={t("agent.newThread")} />
      </ThreadListItemPrimitive.Trigger>
      <ThreadListItemPrimitive.Delete className="mr-1 hidden size-7 items-center justify-center rounded text-gray-500 hover:bg-gray-200 hover:text-red-600 group-hover:flex group-data-[active]:flex">
        <Trash2 className="h-3.5 w-3.5" />
      </ThreadListItemPrimitive.Delete>
    </ThreadListItemPrimitive.Root>
  );
}

function SessionSidebar() {
  const { t } = useI18n();

  return (
    <aside className="flex h-full w-56 shrink-0 flex-col border-r border-gray-200 bg-gray-50">
      <div className="flex h-11 shrink-0 items-center border-b border-gray-200 px-3">
        <span className="text-sm font-medium text-gray-800">{t("agent.sessions")}</span>
      </div>
      <ThreadListPrimitive.Root className="flex min-h-0 flex-1 flex-col gap-1 p-2">
        <ThreadListPrimitive.New className="flex h-9 items-center gap-2 rounded-xs border border-gray-200 bg-white px-2.5 text-sm text-gray-700 hover:bg-gray-100">
          <Plus className="h-4 w-4" />
          {t("agent.newThread")}
        </ThreadListPrimitive.New>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <ThreadListPrimitive.Items>
            {() => <ThreadListItem />}
          </ThreadListPrimitive.Items>
        </div>
      </ThreadListPrimitive.Root>
    </aside>
  );
}

function ComposerAttachment() {
  const { t } = useI18n();
  const file = useAuiState((state) => state.attachment.file);
  const name = useAuiState((state) => state.attachment.name);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <AttachmentPrimitive.Root className="aui-attachment-root relative">
      <div className="relative size-14 overflow-hidden rounded-[8px] bg-gray-100 ring-1 ring-black/10 ring-inset">
        {previewUrl ? (
          <Image
            src={previewUrl}
            alt={name}
            width={56}
            height={56}
            unoptimized
            className="size-full object-cover"
          />
        ) : (
          <AttachmentPrimitive.unstable_Thumb className="flex size-full items-center justify-center text-[10px] text-gray-600" />
        )}
      </div>
      <AttachmentPrimitive.Remove
        aria-label={t("agent.removeAttachment")}
        className="absolute end-1 top-1 flex size-5 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70"
      >
        <X className="size-3 stroke-[2.5]" />
      </AttachmentPrimitive.Remove>
    </AttachmentPrimitive.Root>
  );
}

const MODEL_CONTEXT_WINDOW = 1_000_000;

function formatTokenCount(value: number): string {
  if (value < 1000) return String(Math.round(value));
  if (value < 1_000_000) {
    const thousands = value / 1000;
    const rounded =
      thousands >= 100
        ? String(Math.round(thousands))
        : thousands.toFixed(1).replace(/\.0$/, "");
    return `${rounded}k`;
  }
  const millions = value / 1_000_000;
  const rounded =
    millions >= 10
      ? String(Math.round(millions))
      : millions.toFixed(1).replace(/\.0$/, "");
  return `${rounded}M`;
}

function AgentContextUsage() {
  const { t } = useI18n();
  const { usage } = useAgentRunError();

  if (!usage) return null;

  const totalTokens = Math.min(usage.totalTokens, MODEL_CONTEXT_WINDOW);
  const percent = Math.min(
    (usage.totalTokens / MODEL_CONTEXT_WINDOW) * 100,
    100,
  );
  const segments = [
    usage.inputTokens != null && usage.inputTokens > 0
      ? { label: t("agent.usageInput"), value: usage.inputTokens }
      : null,
    usage.cachedInputTokens != null && usage.cachedInputTokens > 0
      ? { label: t("agent.usageCachedInput"), value: usage.cachedInputTokens }
      : null,
    usage.outputTokens != null && usage.outputTokens > 0
      ? { label: t("agent.usageOutput"), value: usage.outputTokens }
      : null,
    usage.reasoningTokens != null && usage.reasoningTokens > 0
      ? { label: t("agent.usageReasoning"), value: usage.reasoningTokens }
      : null,
  ].filter((row): row is { label: string; value: number } => row != null);

  return (
    <AgentHoverCard
      side="top"
      align="end"
      className="w-56 rounded-[10px] border border-black/10 bg-white p-3 text-left text-xs shadow-sm"
      trigger={
        <span
          tabIndex={0}
          aria-label={t("agent.contextUsage")}
          className="inline-flex h-7 cursor-default items-center rounded-[8px] px-2 font-mono text-[12px] tabular-nums text-[oklch(0.556_0.007_106)] outline-none transition-colors hover:bg-transparent hover:text-[oklch(0.145_0.006_106)] focus-visible:text-[oklch(0.145_0.006_106)]"
        >
          {formatTokenCount(totalTokens)} / {formatTokenCount(MODEL_CONTEXT_WINDOW)}
        </span>
      }
    >
      <div className="flex items-baseline justify-between gap-6 whitespace-nowrap">
        <span className="text-gray-500">
          {t("agent.contextFull", { percent: Math.round(percent) })}
        </span>
        <span className="font-mono tabular-nums text-gray-900">
          {formatTokenCount(totalTokens)} /{" "}
          {formatTokenCount(MODEL_CONTEXT_WINDOW)}
        </span>
      </div>
      <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-gray-100 ring-1 ring-black/10 ring-inset">
        <div
          className={`h-full rounded-full bg-gray-900 transition-[width] duration-300 ${
            usage.totalTokens > 0 ? "min-w-1" : ""
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>
      {segments.length > 0 ? (
        <div className="mt-3 grid gap-1.5">
          {segments.map((row) => (
            <div
              key={row.label}
              className="flex items-baseline justify-between gap-6"
            >
              <span className="text-gray-500">{row.label}</span>
              <span className="font-mono tabular-nums text-gray-900">
                {formatTokenCount(row.value)}
              </span>
            </div>
          ))}
        </div>
      ) : null}
    </AgentHoverCard>
  );
}

function AgentComposer({ landing }: { landing?: boolean }) {
  const { t } = useI18n();

  return (
    <ComposerPrimitive.Root
      className={
        landing
          ? "agent-composer relative w-full max-w-[42rem]"
          : "agent-composer relative mx-auto w-full max-w-(--thread-max-width)"
      }
    >
      <ComposerPrimitive.AttachmentDropzone asChild>
        <div className="flex w-full flex-col rounded-[16px] border border-[oklab(0.145_0_0_/_0.1)] bg-[oklab(0.97_0_0_/_0.3)] transition-colors focus-within:border-[oklab(0.145_0_0_/_0.25)] data-[dragging=true]:border-dashed data-[dragging=true]:border-[oklab(0.145_0_0_/_0.4)]">
          <div className="has-[.aui-attachment-root]:px-3 has-[.aui-attachment-root]:pt-3">
            <div className="aui-composer-attachments flex w-full flex-row items-center gap-2 overflow-x-auto empty:hidden">
              <ComposerPrimitive.Attachments>
                {() => <ComposerAttachment />}
              </ComposerPrimitive.Attachments>
            </div>
          </div>
          <ComposerPrimitive.Input
            placeholder={t("agent.composerPlaceholder")}
            rows={1}
            className="field-sizing-content max-h-48 min-h-[3.3rem] w-full resize-none bg-transparent px-4 pt-4 pb-3 text-base leading-6 text-[oklch(0.145_0.006_106)] placeholder:text-[oklch(0.556_0.007_106)] focus:outline-none"
          />
          <div className="flex items-center justify-between gap-2 px-2 pb-2">
            <div className="flex min-w-0 items-center gap-1">
              <ComposerPrimitive.AddAttachment
                aria-label={t("agent.addAttachment")}
                className="grid size-7 shrink-0 place-items-center rounded-[8px] text-[oklch(0.556_0.007_106)] transition-colors hover:text-[oklch(0.145_0.006_106)]"
              >
                <Plus className="size-4" size={16} strokeWidth={2} />
              </ComposerPrimitive.AddAttachment>
              <button
                type="button"
                aria-label={t("agent.modelLabel")}
                className="flex h-7 min-w-0 w-fit items-center justify-between gap-2 overflow-hidden rounded-[8px] px-2.5 py-1.5 text-[13px] font-normal whitespace-nowrap text-[oklch(0.556_0.007_106)] transition-colors hover:bg-transparent hover:text-[oklch(0.145_0.006_106)]"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className="flex size-3.5 shrink-0 items-center justify-center">
                    <Image
                      className="size-3.5"
                      alt=""
                      src="/icons/deepseek.svg"
                      width={14}
                      height={14}
                    />
                  </span>
                  <span className="truncate font-medium">DeepSeek V4.1 Flash</span>
                </span>
                <ChevronDown className="size-4 opacity-50" size={16} strokeWidth={2} />
              </button>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <AgentContextUsage />
              <button
                type="button"
                aria-label={t("agent.voiceInput")}
                className="grid size-7 place-items-center rounded-[8px] text-[oklch(0.556_0.007_106)] transition-colors hover:text-[oklch(0.145_0.006_106)]"
              >
                <Mic className="size-4" size={16} strokeWidth={2} />
              </button>
              <AuiIf condition={(state) => !state.thread.isRunning}>
                <ComposerPrimitive.Send
                  aria-label={t("agent.sendMessage")}
                  className="grid size-8 place-items-center rounded-full bg-gray-900 text-white transition-opacity hover:opacity-90 disabled:opacity-40"
                >
                  <ArrowUp className="size-4" size={16} strokeWidth={2} />
                </ComposerPrimitive.Send>
              </AuiIf>
              <AuiIf condition={(state) => state.thread.isRunning}>
                <ComposerPrimitive.Cancel
                  aria-label={t("agent.stopGenerating")}
                  className="grid size-8 place-items-center rounded-full bg-gray-900 text-white transition-opacity hover:opacity-90"
                >
                  <Square className="size-3.5 fill-current" size={14} strokeWidth={2} />
                </ComposerPrimitive.Cancel>
              </AuiIf>
            </div>
          </div>
        </div>
      </ComposerPrimitive.AttachmentDropzone>
    </ComposerPrimitive.Root>
  );
}

function AgentRunErrorBanner() {
  const { t } = useI18n();
  const { error } = useAgentRunError();

  if (!error) return null;

  return (
    <div
      role="alert"
      className="mx-auto w-full max-w-(--thread-max-width) rounded-xs bg-red-50 px-3 py-2 text-sm text-red-600"
    >
      <div className="font-medium">{t("agent.runFailed")}</div>
      <div className="mt-1 whitespace-pre-wrap break-words">{error}</div>
    </div>
  );
}

function AgentThread() {
  const { t } = useI18n();
  const { setError, refreshUsage } = useAgentRunError();
  const isRunning = useAuiState((state) => state.thread.isRunning);

  useEffect(() => {
    if (isRunning) {
      setError(null);
      return;
    }
    void refreshUsage();
  }, [isRunning, refreshUsage, setError]);

  return (
    <ThreadPrimitive.Root
      className="flex h-full min-h-0 flex-col bg-white"
      style={{ ["--thread-max-width" as string]: "42rem" }}
    >
      <AuiIf condition={(state) => state.thread.isEmpty}>
        <div
          className="flex min-h-0 flex-1 flex-col items-center justify-center bg-white px-4"
          style={{ ["--thread-max-width" as string]: "42rem" }}
        >
          <h1 className="mb-8 text-center text-2xl font-medium tracking-tight text-gray-900 sm:text-[1.75rem]">
            {t("agent.emptyGreeting")}
          </h1>
          <AgentComposer landing />
          <div className="mt-3 w-full max-w-[42rem]">
            <AgentRunErrorBanner />
          </div>
        </div>
      </AuiIf>

      <AuiIf condition={(state) => !state.thread.isEmpty}>
        <div className="flex h-11 shrink-0 items-center gap-2 border-b border-gray-200 px-4">
          <Bot className="h-4 w-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-800">{t("sidebar.agent")}</span>
        </div>

        <ThreadPrimitive.Viewport className="relative flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pt-6 md:px-6">
          <div className="mb-12 flex flex-col gap-y-6 empty:hidden">
            <ThreadPrimitive.Messages>
              {({ message }) => {
                if (message.composer.isEditing) return <EditComposer />;
                if (message.role === "user") return <UserMessage />;
                return <AgentAssistantMessage />;
              }}
            </ThreadPrimitive.Messages>
            <AgentRunErrorBanner />
          </div>

          <div className="sticky bottom-0 mt-auto bg-white pb-5">
            <AgentComposer />
          </div>
        </ThreadPrimitive.Viewport>
      </AuiIf>
    </ThreadPrimitive.Root>
  );
}

export function AgentChat() {
  return (
    <AgentRuntimeProvider>
      <div className="agent-chat flex h-[calc(100dvh-5.5rem)] min-h-[28rem] overflow-hidden rounded-xs border border-gray-200 bg-white">
        <SessionSidebar />
        <div className="min-w-0 flex-1">
          <AgentThread />
        </div>
      </div>
    </AgentRuntimeProvider>
  );
}
