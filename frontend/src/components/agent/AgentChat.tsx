"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  ActionBarPrimitive,
  AuiIf,
  AttachmentPrimitive,
  ComposerPrimitive,
  MessagePartPrimitive,
  MessagePrimitive,
  ThreadListItemMorePrimitive,
  ThreadListItemPrimitive,
  ThreadListPrimitive,
  ThreadPrimitive,
  useAui,
  useAuiState,
} from "@assistant-ui/react";
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Mic,
  MoreHorizontal,
  PanelLeft,
  Pencil,
  Pin,
  PinOff,
  Plus,
  RotateCcw,
  Search,
  Square,
  Trash2,
  X,
} from "lucide-react";
import {
  AgentAssistantMessage,
  AgentBranchPicker,
} from "@/components/agent/AgentAssistantMessage";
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
  const { t } = useI18n();
  const name = useAuiState((state) => state.attachment.name);
  const type = useAuiState((state) => state.attachment.type);
  const previewUrl = useAttachmentPreviewUrl();
  const [previewOpen, setPreviewOpen] = useState(false);

  if (type !== "image" || !previewUrl) return null;

  return (
    <AttachmentPrimitive.Root className="aui-attachment-root aui-attachment-root-message relative only:*:first:size-24">
      <button
        type="button"
        onClick={() => setPreviewOpen(true)}
        aria-label={t("agent.previewAttachment", { name })}
        className="relative size-14 cursor-zoom-in overflow-hidden rounded-[8px] bg-gray-100 outline-none after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-black/10 after:transition-colors after:ring-inset hover:after:bg-black/10"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={previewUrl}
          alt=""
          className="size-full object-cover"
        />
      </button>
      {previewOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <button
            type="button"
            aria-label={t("agent.closePreview")}
            className="absolute inset-0"
            onClick={() => setPreviewOpen(false)}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt={name}
            className="relative z-10 max-h-[80dvh] max-w-full rounded-sm object-contain"
          />
        </div>
      ) : null}
    </AttachmentPrimitive.Root>
  );
}

function UserMessage() {
  const { t } = useI18n();

  return (
    <MessagePrimitive.Root className="aui-user-message mx-auto flex w-full max-w-(--thread-max-width) flex-col items-end">
      <div className="w-full has-[.aui-attachment-root]:mb-2">
        <div className="flex w-full flex-row justify-end gap-2 empty:hidden">
          <MessagePrimitive.Attachments>
            {() => <UserMessageAttachment />}
          </MessagePrimitive.Attachments>
        </div>
      </div>
      <div className="relative max-w-[80%]">
        <div className="peer rounded-[1rem] bg-gray-100 px-4 py-2 text-[15px] wrap-break-word text-gray-900 empty:hidden">
          <MessagePrimitive.Parts
            components={{
              Image: () => (
                <div className="py-1">
                  <MessagePartPrimitive.Image className="max-h-56 max-w-full rounded-[2px] object-contain" />
                </div>
              ),
            }}
          />
        </div>
        <ActionBarPrimitive.Root
          hideWhenRunning
          autohide="not-last"
          className="absolute start-0 top-1/2 -translate-x-full -translate-y-1/2 pe-1.5 peer-empty:hidden"
        >
          <ActionBarPrimitive.Edit
            aria-label={t("agent.editMessage")}
            className="p-1 text-gray-500 transition-colors hover:text-gray-900 disabled:opacity-40"
          >
            <Pencil className="size-4" strokeWidth={2} />
          </ActionBarPrimitive.Edit>
        </ActionBarPrimitive.Root>
      </div>
      <AgentBranchPicker className="-me-1 mt-1" />
    </MessagePrimitive.Root>
  );
}

function EditComposer() {
  const { t } = useI18n();

  return (
    <MessagePrimitive.Root className="mx-auto flex w-full max-w-(--thread-max-width) flex-col items-end">
      <ComposerPrimitive.Root className="flex w-full max-w-[85%] flex-col rounded-[1rem] border border-black/10 bg-gray-50/30 transition-colors focus-within:border-black/25">
        <ComposerPrimitive.Input
          autoFocus
          className="field-sizing-content max-h-48 min-h-12 w-full resize-none bg-transparent px-4 pt-3.5 pb-1 text-[15px] leading-6 text-gray-900 outline-none"
        />
        <div className="flex items-center justify-end gap-1.5 px-2.5 pb-2.5">
          <ComposerPrimitive.Cancel className="h-8 rounded-[8px] px-3 text-[13px] text-gray-500 hover:text-gray-900">
            {t("agent.cancelEdit")}
          </ComposerPrimitive.Cancel>
          <ComposerPrimitive.Send className="h-8 rounded-[8px] bg-accent px-3 text-[13px] font-medium text-accent-text hover:bg-accent-hover disabled:opacity-40">
            {t("agent.updateMessage")}
          </ComposerPrimitive.Send>
        </div>
      </ComposerPrimitive.Root>
    </MessagePrimitive.Root>
  );
}

function ThreadListItemRename({
  onDone,
}: {
  onDone: (restoreFocus: boolean) => void;
}) {
  const aui = useAui();
  const title = useAuiState((state) => state.threadListItem.title) ?? "";
  const [value, setValue] = useState(title);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const commit = (restoreFocus: boolean) => {
    const next = value.trim();
    if (next && next !== title) {
      void aui.threadListItem.rename(next);
    }
    onDone(restoreFocus);
  };

  return (
    <input
      ref={inputRef}
      value={value}
      onChange={(event) => setValue(event.target.value)}
      onBlur={() => commit(false)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          commit(true);
        }
        if (event.key === "Escape") {
          event.preventDefault();
          onDone(true);
        }
      }}
      className="mx-1 h-7 min-w-0 flex-1 rounded-[6px] border border-black/10 bg-white px-2 text-[13px] text-gray-900"
    />
  );
}

function ThreadListItemMenu({ onRename }: { onRename: () => void }) {
  const { t } = useI18n();
  const aui = useAui();
  const archived = useAuiState(
    (state) => state.threadListItem.status === "archived",
  );
  const pinned = useAuiState(
    (state) => state.threadListItem.custom?.pinned === "true",
  );

  const togglePinned = () => {
    const custom = { ...(aui.threadListItem.getState().custom ?? {}) };
    if (pinned) {
      delete custom.pinned;
    } else {
      custom.pinned = "true";
    }
    aui.threadListItem.updateCustom(custom);
  };

  return (
    <ThreadListItemMorePrimitive.Root sharedFocusGroup>
      <ThreadListItemMorePrimitive.Trigger asChild>
        <button
          type="button"
          aria-label={t("agent.threadActions")}
          className="absolute end-1 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-sm text-gray-500 opacity-0 transition-colors hover:text-gray-900 group-hover:opacity-100 group-has-focus-visible:opacity-100 group-data-[active]:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100"
        >
          <MoreHorizontal className="size-3.5" />
        </button>
      </ThreadListItemMorePrimitive.Trigger>
      <ThreadListItemMorePrimitive.Content
        side="right"
        align="start"
        sideOffset={6}
        className="z-50 min-w-28 overflow-hidden rounded-[10px] border border-black/10 bg-white p-1 text-gray-900 shadow-sm"
      >
        {archived ? (
          <ThreadListItemPrimitive.Unarchive asChild>
            <ThreadListItemMorePrimitive.Item className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-[13px] outline-none select-none hover:bg-gray-100 focus:bg-gray-100">
              <ArchiveRestore className="size-3.5" />
              {t("agent.unarchiveThread")}
            </ThreadListItemMorePrimitive.Item>
          </ThreadListItemPrimitive.Unarchive>
        ) : (
          <>
            <ThreadListItemMorePrimitive.Item
              className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-[13px] outline-none select-none hover:bg-gray-100 focus:bg-gray-100"
              onSelect={onRename}
            >
              <Pencil className="size-3.5" />
              {t("agent.renameThread")}
            </ThreadListItemMorePrimitive.Item>
            <ThreadListItemMorePrimitive.Item
              className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-[13px] outline-none select-none hover:bg-gray-100 focus:bg-gray-100"
              onSelect={togglePinned}
            >
              {pinned ? (
                <PinOff className="size-3.5" />
              ) : (
                <Pin className="size-3.5" />
              )}
              {pinned ? t("agent.unpinThread") : t("agent.pinThread")}
            </ThreadListItemMorePrimitive.Item>
            <ThreadListItemPrimitive.Archive asChild>
              <ThreadListItemMorePrimitive.Item className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-[13px] outline-none select-none hover:bg-gray-100 focus:bg-gray-100">
                <Archive className="size-3.5" />
                {t("agent.archiveThread")}
              </ThreadListItemMorePrimitive.Item>
            </ThreadListItemPrimitive.Archive>
          </>
        )}
        <ThreadListItemPrimitive.Delete asChild>
          <ThreadListItemMorePrimitive.Item className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-[13px] text-red-600 outline-none select-none hover:bg-red-50 focus:bg-red-50">
            <Trash2 className="size-3.5" />
            {t("common.delete")}
          </ThreadListItemMorePrimitive.Item>
        </ThreadListItemPrimitive.Delete>
      </ThreadListItemMorePrimitive.Content>
    </ThreadListItemMorePrimitive.Root>
  );
}

function ThreadListItem({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useI18n();
  const [isRenaming, setIsRenaming] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef(false);

  useEffect(() => {
    if (isRenaming || !restoreFocusRef.current) return;
    restoreFocusRef.current = false;
    triggerRef.current?.focus();
  }, [isRenaming]);

  return (
    <ThreadListItemPrimitive.Root className="group relative flex min-h-8 items-center rounded-[8px] text-[13px] text-gray-500 transition-colors hover:bg-black/[0.04] has-data-[state=open]:bg-black/[0.04] data-[active]:bg-black/[0.06] data-[active]:text-gray-900">
      {isRenaming ? (
        <ThreadListItemRename
          onDone={(restoreFocus) => {
            restoreFocusRef.current = restoreFocus;
            setIsRenaming(false);
          }}
        />
      ) : (
        <ThreadListItemPrimitive.Trigger
          ref={triggerRef}
          onClick={onNavigate}
          className="flex h-8 min-w-0 flex-1 items-center px-2 text-left outline-none group-hover:pe-8 group-has-focus-visible:pe-8 group-has-data-[state=open]:pe-8 group-data-[active]:pe-8"
        >
          <span className="min-w-0 truncate">
            <ThreadListItemPrimitive.Title fallback={t("agent.newThread")} />
          </span>
        </ThreadListItemPrimitive.Trigger>
      )}
      {!isRenaming ? (
        <ThreadListItemMenu onRename={() => setIsRenaming(true)} />
      ) : null}
    </ThreadListItemPrimitive.Root>
  );
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function asDate(value: Date | string | undefined): Date | undefined {
  if (!value) return undefined;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function threadGroupKey(
  lastMessageAt: Date | string | undefined,
): "today" | "yesterday" | "earlier" {
  const date = asDate(lastMessageAt);
  if (!date) return "today";
  const today = startOfDay(new Date());
  const day = startOfDay(date);
  const diffDays = Math.round((today - day) / 86_400_000);
  if (diffDays <= 0) return "today";
  if (diffDays === 1) return "yesterday";
  return "earlier";
}

function SessionSidebar({
  onNavigate,
  onCollapse,
}: {
  onNavigate?: () => void;
  onCollapse?: () => void;
}) {
  const { t } = useI18n();
  const aui = useAui();
  const [search, setSearch] = useState("");
  const [archivedOpen, setArchivedOpen] = useState(false);
  const threadItems = useAuiState((state) => state.threads.threadItems);
  const threadIds = useAuiState((state) => state.threads.threadIds);
  const threadsLoading = useAuiState((state) => state.threads.isLoading);
  const threadsLoadError = useAuiState(
    (state) => state.threads.loadError !== undefined,
  );
  const archivedCount = useAuiState(
    (state) => state.threads.archivedThreadIds.length,
  );
  const query = search.trim().toLowerCase();
  const hasThreads = threadIds.length > 0;
  const hasArchived = archivedCount > 0;

  const visibleIds = useMemo(() => {
    const ids = new Set<string>();
    for (const item of threadItems) {
      if (item.status === "archived") continue;
      const title = (item.title ?? t("agent.newThread")).toLowerCase();
      if (query && !title.includes(query)) continue;
      ids.add(item.id);
    }
    return ids;
  }, [query, t, threadItems]);

  const pinnedIds = useMemo(() => {
    const ids = new Set<string>();
    for (const item of threadItems) {
      if (!visibleIds.has(item.id)) continue;
      if (item.custom?.pinned === "true") ids.add(item.id);
    }
    return ids;
  }, [threadItems, visibleIds]);

  const headerById = useMemo(() => {
    const headers = new Map<string, string>();
    let lastGroup: "today" | "yesterday" | "earlier" | "" = "";
    for (const item of threadItems) {
      if (!visibleIds.has(item.id) || pinnedIds.has(item.id)) continue;
      const group = threadGroupKey(item.lastMessageAt);
      if (group !== lastGroup) {
        headers.set(
          item.id,
          group === "today"
            ? t("agent.today")
            : group === "yesterday"
              ? t("agent.yesterday")
              : t("agent.earlier"),
        );
        lastGroup = group;
      }
    }
    return headers;
  }, [pinnedIds, t, threadItems, visibleIds]);

  const archivedVisible = useMemo(() => {
    if (!query) return archivedCount > 0;
    return threadItems.some((item) => {
      if (item.status !== "archived") return false;
      const title = (item.title ?? t("agent.newThread")).toLowerCase();
      return title.includes(query);
    });
  }, [archivedCount, query, t, threadItems]);

  return (
    <aside className="flex h-full w-60 shrink-0 flex-col border-r border-black/10 bg-black/[0.025]">
      <div className="flex h-12 shrink-0 items-center gap-2 border-b border-black/10 px-4">
        <span className="text-[13px] font-medium text-gray-800">
          {t("agent.sessions")}
        </span>
        {onCollapse ? (
          <button
            type="button"
            onClick={onCollapse}
            aria-label={t("agent.collapseThreads")}
            aria-expanded
            className="-me-1.5 ms-auto grid size-7 shrink-0 place-items-center rounded-[8px] text-gray-500 transition-colors hover:text-gray-900"
          >
            <PanelLeft className="size-4" />
          </button>
        ) : null}
      </div>
      <ThreadListPrimitive.Root className="flex min-h-0 flex-1 flex-col p-3">
        <ThreadListPrimitive.New
          onClick={onNavigate}
          className="flex h-8 w-full shrink-0 items-center gap-2 rounded-[8px] border border-black/10 bg-white px-2.5 text-[13px] text-gray-800 hover:border-black/25"
        >
          <Plus className="size-3.5" />
          {t("agent.newThread")}
        </ThreadListPrimitive.New>
        {hasThreads ? (
          <label className="relative mt-1 mb-4 block">
            <Search className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("agent.searchThreads")}
              className="h-8 w-full rounded-[8px] border border-black/10 bg-white ps-8 pe-2.5 text-[13px] text-gray-800 placeholder:text-gray-400"
            />
          </label>
        ) : null}
        <div className="-mx-3 min-h-0 flex-1 overflow-y-auto px-3">
          {threadsLoading && !hasThreads ? (
            <div
              role="status"
              aria-label={t("agent.loadingThreads")}
              className="mt-5 flex flex-col gap-0.5"
            >
              {["w-full", "w-4/5", "w-11/12", "w-3/5", "w-4/5"].map(
                (width, index) => (
                  <div key={index} className="flex h-8 items-center px-2">
                    <div
                      className={`h-3.5 animate-pulse rounded bg-gray-200 motion-reduce:animate-none ${width}`}
                    />
                  </div>
                ),
              )}
            </div>
          ) : !threadsLoading &&
            threadsLoadError &&
            !hasThreads &&
            !hasArchived ? (
            <div
              role="alert"
              className="mt-4 flex flex-col items-start gap-2 px-2 text-[13px]"
            >
              <p className="leading-5 text-gray-500">
                {t("agent.threadsLoadError")}
              </p>
              <button
                type="button"
                onClick={() => void aui.threads.reload()}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[8px] border border-black/10 bg-white px-2.5 transition-colors hover:border-black/25 hover:bg-black/[0.04]"
              >
                <RotateCcw className="size-3.5" />
                {t("agent.retry")}
              </button>
            </div>
          ) : query && visibleIds.size === 0 && !archivedVisible ? (
            <p className="mt-5 px-2 text-[13px] text-gray-500">
              {t("agent.noThreadsFound")}
            </p>
          ) : (
            <>
              {pinnedIds.size > 0 ? (
                <>
                  <p className="mt-5 mb-1 px-2 text-xs font-medium text-gray-500">
                    {t("agent.pinned")}
                  </p>
                  <div className="flex flex-col gap-0.5">
                    <ThreadListPrimitive.Items>
                      {({ threadListItem }) => {
                        if (!pinnedIds.has(threadListItem.id)) return null;
                        return <ThreadListItem onNavigate={onNavigate} />;
                      }}
                    </ThreadListPrimitive.Items>
                  </div>
                </>
              ) : null}
              <div className="flex flex-col gap-0.5">
                <ThreadListPrimitive.Items>
                  {({ threadListItem }) => {
                    if (
                      !visibleIds.has(threadListItem.id) ||
                      pinnedIds.has(threadListItem.id)
                    ) {
                      return null;
                    }
                    const header = headerById.get(threadListItem.id);
                    return (
                      <div>
                        {header ? (
                          <p className="mt-5 mb-1 px-2 text-xs font-medium text-gray-500">
                            {header}
                          </p>
                        ) : null}
                        <ThreadListItem onNavigate={onNavigate} />
                      </div>
                    );
                  }}
                </ThreadListPrimitive.Items>
              </div>
              <ThreadListPrimitive.LoadMore className="mt-1 flex h-8 shrink-0 items-center rounded-[8px] px-2 text-[13px] text-gray-500 transition-colors hover:text-gray-900 disabled:hidden">
                {t("agent.loadMore")}
              </ThreadListPrimitive.LoadMore>
              {archivedVisible ? (
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => setArchivedOpen((prev) => !prev)}
                    aria-expanded={archivedOpen}
                    className="mb-1 flex w-full items-center gap-1 px-2 text-xs font-medium text-gray-500 transition-colors hover:text-gray-900"
                  >
                    <ChevronDown
                      className={`size-3 transition-transform ${
                        archivedOpen ? "" : "-rotate-90"
                      }`}
                    />
                    {t("agent.archivedCount", { count: archivedCount })}
                  </button>
                  {archivedOpen ? (
                    <div className="flex flex-col gap-0.5">
                      <ThreadListPrimitive.Items archived>
                        {({ threadListItem }) => {
                          if (query) {
                            const title = (
                              threadListItem.title ?? t("agent.newThread")
                            ).toLowerCase();
                            if (!title.includes(query)) return null;
                          }
                          return <ThreadListItem onNavigate={onNavigate} />;
                        }}
                      </ThreadListPrimitive.Items>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </>
          )}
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
    <AttachmentPrimitive.Root className="aui-attachment-root agent-attachment-in relative">
      <div className="relative size-14 overflow-hidden rounded-[8px] bg-gray-100 after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-black/10 after:transition-colors after:ring-inset hover:after:bg-black/10">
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
        <span
          className={
            percent > 85
              ? "text-red-500"
              : percent >= 65
                ? "text-amber-500"
                : "text-gray-500"
          }
        >
          {t("agent.contextFull", { percent: Math.round(percent) })}
        </span>
        <span className="font-mono tabular-nums text-gray-900">
          {formatTokenCount(totalTokens)} /{" "}
          {formatTokenCount(MODEL_CONTEXT_WINDOW)}
        </span>
      </div>
      <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-gray-100 ring-1 ring-black/10 ring-inset">
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${
            percent > 85
              ? "bg-red-500"
              : percent >= 65
                ? "bg-amber-500"
                : "bg-gray-900"
          } ${usage.totalTokens > 0 ? "min-w-1" : ""}`}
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
        <div className="flex w-full flex-col rounded-[1rem] border border-[oklab(0.145_0_0_/_0.1)] bg-[oklab(0.97_0_0_/_0.3)] transition-colors focus-within:border-[oklab(0.145_0_0_/_0.25)] data-[dragging=true]:border-dashed data-[dragging=true]:border-[oklab(0.145_0_0_/_0.4)]">
          <div className="has-[.aui-attachment-root]:px-3 has-[.aui-attachment-root]:pt-3">
            <div className="aui-composer-attachments flex w-full flex-row items-center gap-2 overflow-x-auto empty:hidden">
              <ComposerPrimitive.Attachments>
                {() => <ComposerAttachment />}
              </ComposerPrimitive.Attachments>
            </div>
          </div>
          <ComposerPrimitive.Input
            data-composer-input
            placeholder={t("agent.composerPlaceholder")}
            rows={1}
            className="field-sizing-content max-h-48 w-full resize-none bg-transparent px-4 pt-3 pb-2 text-base leading-6 text-[oklch(0.145_0.006_106)] placeholder:text-[oklch(0.556_0.007_106)] focus:outline-none"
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
              <AuiIf
                condition={(state) =>
                  state.thread.capabilities.dictation &&
                  state.composer.dictation == null
                }
              >
                <ComposerPrimitive.Dictate
                  aria-label={t("agent.voiceInput")}
                  className="grid size-7 place-items-center rounded-[8px] text-[oklch(0.556_0.007_106)] transition-colors hover:text-[oklch(0.145_0.006_106)] disabled:opacity-40"
                >
                  <Mic className="size-4" size={16} strokeWidth={2} />
                </ComposerPrimitive.Dictate>
              </AuiIf>
              <AuiIf condition={(state) => state.composer.dictation != null}>
                <ComposerPrimitive.StopDictation
                  aria-label={t("agent.stopVoiceInput")}
                  className="grid size-7 place-items-center rounded-[8px] text-red-600 transition-colors"
                >
                  <Square className="size-3 animate-pulse fill-current" size={12} strokeWidth={2} />
                </ComposerPrimitive.StopDictation>
              </AuiIf>
              <AuiIf condition={(state) => !state.thread.isRunning}>
                <ComposerPrimitive.Send
                  aria-label={t("agent.sendMessage")}
                  className="grid size-7 place-items-center rounded-[8px] bg-accent text-accent-text transition-colors hover:bg-accent-hover disabled:opacity-40"
                >
                  <ArrowUp className="size-4" size={16} strokeWidth={2} />
                </ComposerPrimitive.Send>
              </AuiIf>
              <AuiIf condition={(state) => state.thread.isRunning}>
                <ComposerPrimitive.Cancel
                  aria-label={t("agent.stopGenerating")}
                  className="grid size-7 place-items-center rounded-[8px] bg-gray-900 text-white transition-opacity hover:opacity-90"
                >
                  <Square className="size-3 fill-current" size={12} strokeWidth={2} />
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

function AgentThread({
  sidebarCollapsed,
  onOpenThreads,
}: {
  sidebarCollapsed: boolean;
  onOpenThreads: () => void;
}) {
  const { t } = useI18n();
  const { setError, refreshUsage } = useAgentRunError();
  const isRunning = useAuiState((state) => state.thread.isRunning);
  const isEmpty = useAuiState(
    (state) =>
      state.thread.messages.length === 0 &&
      (!state.thread.isLoading || state.threads.isLoading),
  );
  const isHistoryLoading = useAuiState(
    (state) =>
      state.thread.messages.length === 0 &&
      state.thread.isLoading &&
      !state.thread.isDisabled &&
      !state.threads.isLoading,
  );
  const threadTitle =
    useAuiState((state) => state.threadListItem.title) ?? t("agent.newThread");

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
      <div className="flex h-12 shrink-0 items-center gap-2 border-b border-black/10 px-4 md:px-5">
        <button
          type="button"
          onClick={onOpenThreads}
          aria-label={t("agent.openThreads")}
          className="-ms-1.5 grid size-7 shrink-0 place-items-center rounded-[8px] text-gray-500 transition-colors hover:text-gray-900 md:hidden"
        >
          <PanelLeft className="size-4" />
        </button>
        {sidebarCollapsed ? (
          <button
            type="button"
            onClick={onOpenThreads}
            aria-label={t("agent.showThreads")}
            aria-expanded={false}
            className="-ms-1.5 hidden size-7 shrink-0 place-items-center rounded-[8px] text-gray-500 transition-colors hover:text-gray-900 md:grid"
          >
            <PanelLeft className="size-4" />
          </button>
        ) : null}
        <span className="min-w-0 truncate text-[13px] font-medium text-gray-800">
          {threadTitle}
        </span>
      </div>

      <ThreadPrimitive.Viewport
        turnAnchor="top"
        className={`relative flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pt-6 [scrollbar-gutter:stable_both-edges] md:px-6 ${
          isEmpty ? "justify-center" : ""
        }`}
      >
        {isEmpty ? (
          <div className="agent-empty-greeting mx-auto mb-8 flex w-full max-w-(--thread-max-width) flex-col items-center text-center">
            <p className="text-center text-[1.5rem] leading-snug font-[550] tracking-[-0.01em] text-gray-900">
              {t("agent.emptyGreeting")}
            </p>
          </div>
        ) : null}
        {isHistoryLoading ? (
          <div
            role="status"
            className="agent-history-skeleton mx-auto flex w-full max-w-(--thread-max-width) flex-col gap-y-6"
          >
            <span className="sr-only">{t("agent.loadingConversation")}</span>
            <div className="ml-auto h-9 w-2/5 animate-pulse rounded-[1rem] bg-gray-100 motion-reduce:animate-none" />
            <div className="flex flex-col gap-y-2">
              <div className="h-4 w-11/12 animate-pulse rounded bg-gray-100 motion-reduce:animate-none" />
              <div className="h-4 w-4/5 animate-pulse rounded bg-gray-100 motion-reduce:animate-none" />
              <div className="h-4 w-3/5 animate-pulse rounded bg-gray-100 motion-reduce:animate-none" />
            </div>
            <div className="ml-auto h-9 w-1/3 animate-pulse rounded-[1rem] bg-gray-100 motion-reduce:animate-none" />
            <div className="flex flex-col gap-y-2">
              <div className="h-4 w-10/12 animate-pulse rounded bg-gray-100 motion-reduce:animate-none" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-gray-100 motion-reduce:animate-none" />
            </div>
          </div>
        ) : null}
        <div className="mb-12 flex flex-col gap-y-6 empty:hidden">
          <ThreadPrimitive.Messages>
            {({ message }) => {
              if (message.composer.isEditing) return <EditComposer />;
              if (message.role === "user") return <UserMessage />;
              return <AgentAssistantMessage />;
            }}
          </ThreadPrimitive.Messages>
          {!isEmpty ? <AgentRunErrorBanner /> : null}
        </div>

        <ThreadPrimitive.ViewportFooter
          className={`mx-auto flex w-full max-w-(--thread-max-width) flex-col gap-3 overflow-visible bg-white pb-5 ${
            isEmpty ? "" : "sticky bottom-0 mt-auto"
          }`}
        >
          <ThreadPrimitive.ScrollToBottom asChild>
            <button
              type="button"
              aria-label={t("agent.scrollToBottom")}
              className="absolute -top-11 z-10 grid size-8 place-items-center self-center rounded-[8px] border border-black/10 bg-white transition-colors hover:border-black/25 disabled:invisible"
            >
              <ArrowDown className="size-4" />
            </button>
          </ThreadPrimitive.ScrollToBottom>
          <AgentComposer landing={isEmpty} />
          {isEmpty ? <AgentRunErrorBanner /> : null}
        </ThreadPrimitive.ViewportFooter>
      </ThreadPrimitive.Viewport>
    </ThreadPrimitive.Root>
  );
}

export function AgentChat() {
  const { t } = useI18n();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <AgentRuntimeProvider>
      <div className="agent-chat relative flex h-[calc(100dvh-5.5rem)] min-h-[28rem] overflow-hidden rounded-xs border border-gray-200 bg-white">
        {mobileSidebarOpen ? (
          <button
            type="button"
            aria-label={t("sidebar.closeSidebar")}
            className="absolute inset-0 z-10 bg-black/30 md:hidden"
            onClick={() => setMobileSidebarOpen(false)}
          />
        ) : null}
        <div
          className={`${
            mobileSidebarOpen ? "absolute inset-y-0 start-0 z-20 flex" : "hidden"
          } ${sidebarCollapsed ? "md:hidden" : "md:relative md:flex"}`}
        >
          <SessionSidebar
            onNavigate={() => setMobileSidebarOpen(false)}
            onCollapse={() => {
              setMobileSidebarOpen(false);
              setSidebarCollapsed(true);
            }}
          />
        </div>
        <div className="min-w-0 flex-1">
          <AgentThread
            sidebarCollapsed={sidebarCollapsed}
            onOpenThreads={() => {
              setSidebarCollapsed(false);
              setMobileSidebarOpen(true);
            }}
          />
        </div>
      </div>
    </AgentRuntimeProvider>
  );
}
