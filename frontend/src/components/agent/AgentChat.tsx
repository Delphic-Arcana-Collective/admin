"use client";

import {
  AuiIf,
  ComposerPrimitive,
  ErrorPrimitive,
  MessagePrimitive,
  ThreadListItemPrimitive,
  ThreadListPrimitive,
  ThreadPrimitive,
} from "@assistant-ui/react";
import { ArrowUp, Bot, MessageSquarePlus, Plus, Trash2 } from "lucide-react";
import { AgentRuntimeProvider } from "@/components/agent/AgentRuntimeProvider";
import { useI18n } from "@/i18n";

function UserMessage() {
  return (
    <MessagePrimitive.Root className="flex justify-end">
      <div className="max-w-[min(85%,42rem)] rounded-xs bg-gray-800 px-3 py-2 text-sm text-white">
        <MessagePrimitive.Parts />
      </div>
    </MessagePrimitive.Root>
  );
}

function AssistantMessage() {
  return (
    <MessagePrimitive.Root className="flex flex-col items-start gap-1">
      <div className="max-w-[min(85%,42rem)] rounded-xs bg-gray-100 px-3 py-2 text-sm text-gray-800">
        <MessagePrimitive.Parts />
      </div>
      <ErrorPrimitive.Root className="max-w-[min(85%,42rem)] rounded-xs bg-red-50 px-3 py-2 text-sm text-red-600">
        <ErrorPrimitive.Message />
      </ErrorPrimitive.Root>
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

function AgentThread() {
  const { t } = useI18n();

  return (
    <ThreadPrimitive.Root className="flex h-full min-h-0 flex-col bg-white">
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-gray-200 px-4">
        <Bot className="h-4 w-4 text-gray-500" />
        <span className="text-sm font-medium text-gray-800">{t("sidebar.agent")}</span>
      </div>

      <ThreadPrimitive.Viewport className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-4">
        <AuiIf condition={(state) => state.thread.isEmpty}>
          <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 text-center text-sm text-gray-500">
            <MessageSquarePlus className="h-8 w-8 text-gray-400" />
            <p>{t("agent.emptyHint")}</p>
          </div>
        </AuiIf>

        <ThreadPrimitive.Messages>
          {({ message }) => {
            if (message.role === "user") return <UserMessage />;
            return <AssistantMessage />;
          }}
        </ThreadPrimitive.Messages>
      </ThreadPrimitive.Viewport>

      <div className="shrink-0 border-t border-gray-200 p-4">
        <ComposerPrimitive.Root className="mx-auto flex max-w-3xl items-end gap-2 rounded-xs border border-gray-200 bg-white px-2 py-2">
          <ComposerPrimitive.Input
            placeholder={t("agent.composerPlaceholder")}
            rows={1}
            className="max-h-36 min-h-9 flex-1 resize-none bg-transparent px-1 py-1.5 text-sm text-gray-800 placeholder:text-gray-400 outline-none"
          />
          <ComposerPrimitive.Send className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xs bg-[var(--color-accent)] text-[var(--color-accent-text)] hover:bg-[var(--color-accent-hover)] disabled:opacity-40">
            <ArrowUp className="h-4 w-4" />
          </ComposerPrimitive.Send>
        </ComposerPrimitive.Root>
      </div>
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