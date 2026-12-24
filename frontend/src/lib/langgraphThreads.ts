import type { Client, Thread } from "@langchain/langgraph-sdk";
import type { RemoteThreadListAdapter, ThreadMessage } from "@assistant-ui/react";

const THREAD_STORAGE_KEY = "delphic-admin-agent-thread";
const TITLE_MAX_LENGTH = 40;
const THREAD_LIST_LIMIT = 50;

type ChatThread = Thread<{ messages?: unknown }>;

function readMetadata(thread: ChatThread): Record<string, unknown> {
  if (!thread.metadata || typeof thread.metadata !== "object") return {};
  return thread.metadata as Record<string, unknown>;
}

function readTitle(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const title = value.trim();
  return title ? title : undefined;
}

function clipTitle(value: string): string {
  const title = value.replace(/\s+/g, " ").trim();
  if (title.length <= TITLE_MAX_LENGTH) return title;
  return `${title.slice(0, TITLE_MAX_LENGTH)}…`;
}

function messageText(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .map((part) => {
      if (typeof part === "string") return part;
      if (!part || typeof part !== "object") return "";
      const record = part as { type?: unknown; text?: unknown };
      return record.type === "text" && typeof record.text === "string"
        ? record.text
        : "";
    })
    .join("");
}

function titleFromLangGraphMessages(messages: unknown): string | undefined {
  if (!Array.isArray(messages)) return undefined;
  for (const message of messages) {
    if (!message || typeof message !== "object") continue;
    const record = message as { type?: unknown; content?: unknown };
    if (record.type !== "human" && record.type !== "user") continue;
    const title = clipTitle(messageText(record.content));
    if (title) return title;
  }
  return undefined;
}

function titleFromAssistantMessages(
  messages: readonly ThreadMessage[],
): string | undefined {
  for (const message of messages) {
    if (message.role !== "user") continue;
    const title = clipTitle(
      message.content
        .filter((part) => part.type === "text")
        .map((part) => part.text)
        .join(""),
    );
    if (title) return title;
  }
  return undefined;
}

function threadTitle(thread: ChatThread): string | undefined {
  return (
    readTitle(readMetadata(thread).title) ??
    titleFromLangGraphMessages(thread.values?.messages)
  );
}

function isArchived(thread: ChatThread): boolean {
  return readMetadata(thread).archived === true;
}

function isPinned(thread: ChatThread): boolean {
  const pinned = readMetadata(thread).pinned;
  return pinned === true || pinned === "true";
}

function hasMessages(thread: ChatThread): boolean {
  return (
    Array.isArray(thread.values?.messages) && thread.values.messages.length > 0
  );
}

function readReasoningText(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const text = value.trim();
  return text ? value : undefined;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    !!value &&
    typeof value === "object" &&
    Object.getPrototypeOf(value) === Object.prototype
  );
}

export function normalizeLangGraphReasoning<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => normalizeLangGraphReasoning(item)) as T;
  }
  if (!isPlainObject(value)) return value;

  const next: Record<string, unknown> = {};
  for (const [key, nested] of Object.entries(value)) {
    next[key] = normalizeLangGraphReasoning(nested);
  }

  const kwargs = next.additional_kwargs;
  if (kwargs && typeof kwargs === "object") {
    const extra = { ...(kwargs as Record<string, unknown>) };
    if (extra.reasoning == null) {
      const reasoning = readReasoningText(extra.reasoning_content);
      if (reasoning) {
        extra.reasoning = { type: "reasoning", reasoning };
      }
    }
    next.additional_kwargs = extra;
  }

  return next as T;
}

function threadLastMessageAt(thread: ChatThread): Date | undefined {
  const raw = thread.updated_at || thread.created_at;
  if (!raw) return undefined;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function toThreadMetadata(thread: ChatThread) {
  return {
    status: isArchived(thread) ? ("archived" as const) : ("regular" as const),
    remoteId: thread.thread_id,
    externalId: thread.thread_id,
    title: threadTitle(thread),
    lastMessageAt: threadLastMessageAt(thread),
    custom: isPinned(thread) ? { pinned: "true" } : undefined,
  };
}

async function patchThreadMetadata(
  client: Client,
  threadId: string,
  patch: Record<string, unknown>,
) {
  const thread = await client.threads.get<ChatThread["values"]>(threadId);
  await client.threads.update(threadId, {
    metadata: {
      ...readMetadata(thread),
      ...patch,
    },
  });
}

function titleStream(title: string): ReadableStream {
  return new ReadableStream({
    start(controller) {
      if (title) controller.enqueue(title);
      controller.close();
    },
  });
}

export function readStoredAgentThreadId(): string | undefined {
  if (typeof window === "undefined") return undefined;
  const value = window.localStorage.getItem(THREAD_STORAGE_KEY)?.trim();
  return value ? value : undefined;
}

export function writeStoredAgentThreadId(threadId: string | undefined) {
  if (typeof window === "undefined") return;
  if (!threadId) {
    window.localStorage.removeItem(THREAD_STORAGE_KEY);
    return;
  }
  window.localStorage.setItem(THREAD_STORAGE_KEY, threadId);
}

export function createLangGraphThreadListAdapter(
  client: Client,
): RemoteThreadListAdapter {
  return {
    async list() {
      const threads = await client.threads.search<ChatThread["values"]>({
        limit: THREAD_LIST_LIMIT,
        sortBy: "updated_at",
        sortOrder: "desc",
        metadata: { graph_id: "chat" },
      });
      return {
        threads: threads.filter(hasMessages).map(toThreadMetadata),
      };
    },
    async initialize() {
      const thread = await client.threads.create();
      return { remoteId: thread.thread_id, externalId: thread.thread_id };
    },
    async rename(remoteId, newTitle) {
      await patchThreadMetadata(client, remoteId, { title: newTitle });
    },
    async updateCustom(remoteId, custom) {
      await patchThreadMetadata(client, remoteId, {
        pinned: custom?.pinned === "true",
      });
    },
    async archive(remoteId) {
      await patchThreadMetadata(client, remoteId, { archived: true });
    },
    async unarchive(remoteId) {
      await patchThreadMetadata(client, remoteId, { archived: false });
    },
    async delete(remoteId) {
      await client.threads.delete(remoteId);
    },
    async fetch(threadId) {
      const thread = await client.threads.get<ChatThread["values"]>(threadId);
      return toThreadMetadata(thread);
    },
    async generateTitle(remoteId, messages) {
      const title = titleFromAssistantMessages(messages) ?? "";
      if (title) {
        await patchThreadMetadata(client, remoteId, { title });
      }
      return titleStream(title);
    },
  };
}
