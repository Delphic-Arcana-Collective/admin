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
import { ArrowUp, Bot, Check, ChevronDown, Copy, Mic, Plus, Square, Trash2, X } from "lucide-react";
import { AgentAssistantMessage } from "@/components/agent/AgentAssistantMessage";
import { AgentRuntimeProvider } from "@/components/agent/AgentRuntimeProvider";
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
  const isCopied = useAuiState((state) => state.message.isCopied);

  return (
    <MessagePrimitive.Root className="flex flex-col items-end gap-1">
      <div className="max-w-[min(85%,42rem)] rounded-xs bg-gray-800 px-3 py-2 text-sm text-white">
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
      <ActionBarPrimitive.Root
        hideWhenRunning
        autohide="never"
        className="flex items-center"
      >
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
      </ActionBarPrimitive.Root>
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

function AgentComposer({ landing }: { landing?: boolean }) {
  const { t } = useI18n();

  return (
    <ComposerPrimitive.Root
      className={
        landing
          ? "agent-composer relative w-full max-w-[44rem]"
          : "agent-composer relative mx-auto w-full max-w-[44rem]"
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
                className="flex h-7 min-w-0 w-fit items-center justify-between gap-2 overflow-hidden rounded-[8px] px-2.5 py-1.5 text-[13px] font-normal whitespace-nowrap text-[oklch(0.556_0.007_106)] transition-colors hover:bg-black/[0.04] hover:text-[oklch(0.145_0.006_106)]"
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
                  className="grid size-7 place-items-center rounded-[8px] bg-[var(--color-accent)] text-[var(--color-accent-text)] transition-opacity disabled:opacity-40"
                >
                  <ArrowUp className="size-4" size={16} strokeWidth={2} />
                </ComposerPrimitive.Send>
              </AuiIf>
              <AuiIf condition={(state) => state.thread.isRunning}>
                <ComposerPrimitive.Cancel
                  aria-label={t("agent.stopGenerating")}
                  className="grid size-7 place-items-center rounded-[8px] bg-[var(--color-accent)] text-[var(--color-accent-text)] transition-opacity"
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

function AgentThread() {
  const { t } = useI18n();

  return (
    <ThreadPrimitive.Root className="flex h-full min-h-0 flex-col bg-white">
      <AuiIf condition={(state) => state.thread.isEmpty}>
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center bg-white px-4">
          <h1 className="mb-8 text-center text-2xl font-medium tracking-tight text-gray-900 sm:text-[1.75rem]">
            {t("agent.emptyGreeting")}
          </h1>
          <AgentComposer landing />
        </div>
      </AuiIf>

      <AuiIf condition={(state) => !state.thread.isEmpty}>
        <div className="flex h-11 shrink-0 items-center gap-2 border-b border-gray-200 px-4">
          <Bot className="h-4 w-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-800">{t("sidebar.agent")}</span>
        </div>

        <ThreadPrimitive.Viewport className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-4">
          <ThreadPrimitive.Messages>
            {({ message }) => {
              if (message.role === "user") return <UserMessage />;
              return <AgentAssistantMessage />;
            }}
          </ThreadPrimitive.Messages>
        </ThreadPrimitive.Viewport>

        <div className="mx-auto w-full max-w-[44rem] shrink-0 px-4 pb-4">
          <AgentComposer />
        </div>
      </AuiIf>
    </ThreadPrimitive.Root>
  );
}

export function AgentChat() {
  return (
    <AgentRuntimeProvider>
      <div className="flex h-[calc(100dvh-5.5rem)] min-h-[28rem] overflow-hidden rounded-xs border border-gray-200 bg-white">
        <SessionSidebar />
        <div className="min-w-0 flex-1">
          <AgentThread />
        </div>
      </div>
    </AgentRuntimeProvider>
  );
}
