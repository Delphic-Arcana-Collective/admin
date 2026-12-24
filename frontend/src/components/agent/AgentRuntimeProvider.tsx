"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AssistantRuntimeProvider,
  SimpleImageAttachmentAdapter,
  WebSpeechDictationAdapter,
  WebSpeechSynthesisAdapter,
} from "@assistant-ui/react";
import {
  unstable_createLangGraphStream,
  useLangGraphRuntime,
  type LangChainMessage,
} from "@assistant-ui/react-langgraph";
import {
  createLangGraphClient,
  LANGGRAPH_ASSISTANT_ID,
} from "@/lib/langgraphClient";
import {
  createLangGraphThreadListAdapter,
  normalizeLangGraphReasoning,
  readStoredAgentThreadId,
  writeStoredAgentThreadId,
} from "@/lib/langgraphThreads";

export type AgentTokenUsage = {
  totalTokens: number;
  inputTokens?: number;
  cachedInputTokens?: number;
  outputTokens?: number;
  reasoningTokens?: number;
};

type AgentRunErrorContextValue = {
  error: string | null;
  setError: (value: string | null) => void;
  usage: AgentTokenUsage | null;
  refreshUsage: () => Promise<void>;
};

type UsageMetadata = {
  input_tokens?: unknown;
  output_tokens?: unknown;
  total_tokens?: unknown;
  input_token_details?: { cache_read?: unknown };
  output_token_details?: { reasoning?: unknown };
};

function readFiniteNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

export function readTokenUsageFromGraphPayload(
  payload: unknown,
): AgentTokenUsage | null {
  const fromMessages = readTokenUsageFromMessages(payload);
  if (fromMessages) return fromMessages;
  if (!payload || typeof payload !== "object") return null;

  if ("messages" in payload) {
    const nested = readTokenUsageFromMessages(
      (payload as { messages: unknown }).messages,
    );
    if (nested) return nested;
  }

  for (const value of Object.values(payload)) {
    const nested = readTokenUsageFromGraphPayload(value);
    if (nested) return nested;
  }

  return null;
}

export function readTokenUsageFromMessages(
  messages: unknown,
): AgentTokenUsage | null {
  if (!Array.isArray(messages)) return null;

  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (!message || typeof message !== "object") continue;

    const record = message as {
      type?: unknown;
      usage_metadata?: UsageMetadata;
    };
    if (
      record.type !== "ai" &&
      record.type !== "AIMessage" &&
      record.type !== "AIMessageChunk"
    ) {
      continue;
    }

    const metadata = record.usage_metadata;
    if (!metadata || typeof metadata !== "object") continue;

    const inputTokens = readFiniteNumber(metadata.input_tokens);
    const outputTokens = readFiniteNumber(metadata.output_tokens);
    const totalTokens =
      readFiniteNumber(metadata.total_tokens) ??
      (inputTokens != null || outputTokens != null
        ? (inputTokens ?? 0) + (outputTokens ?? 0)
        : undefined);
    if (totalTokens == null) continue;

    return {
      totalTokens,
      inputTokens,
      cachedInputTokens: readFiniteNumber(
        metadata.input_token_details?.cache_read,
      ),
      outputTokens,
      reasoningTokens: readFiniteNumber(
        metadata.output_token_details?.reasoning,
      ),
    };
  }

  return null;
}

const AgentRunErrorContext = createContext<AgentRunErrorContextValue | null>(
  null,
);

export function formatRunError(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message;
  if (typeof error === "string" && error.trim()) return error;
  if (error && typeof error === "object") {
    const payload = error as { error?: unknown; message?: unknown };
    const name = typeof payload.error === "string" ? payload.error.trim() : "";
    const message =
      typeof payload.message === "string" ? payload.message.trim() : "";
    if (name && message) return `${name}: ${message}`;
    if (message) return message;
    if (name) return name;
  }
  return "Unknown error";
}

export function useAgentRunError(): AgentRunErrorContextValue {
  const ctx = useContext(AgentRunErrorContext);
  if (!ctx) {
    throw new Error("useAgentRunError must be used within AgentRuntimeProvider");
  }
  return ctx;
}

export function AgentRuntimeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const client = useMemo(() => createLangGraphClient(), []);
  const stream = useMemo(() => {
    const baseStream = unstable_createLangGraphStream({
      client,
      assistantId: LANGGRAPH_ASSISTANT_ID,
    });
    return async (
      messages: Parameters<typeof baseStream>[0],
      config: Parameters<typeof baseStream>[1],
    ) => {
      const source = await baseStream(messages, config);
      return (async function* () {
        for await (const event of source) {
          yield normalizeLangGraphReasoning(event);
        }
      })();
    };
  }, [client]);

  const attachments = useMemo(() => new SimpleImageAttachmentAdapter(), []);
  const speech = useMemo(() => new WebSpeechSynthesisAdapter(), []);
  const dictation = useMemo(() => new WebSpeechDictationAdapter(), []);
  const threadListAdapter = useMemo(
    () => createLangGraphThreadListAdapter(client),
    [client],
  );
  const [error, setErrorState] = useState<string | null>(null);
  const [usage, setUsage] = useState<AgentTokenUsage | null>(null);
  const [threadId, setThreadId] = useState<string | undefined>(undefined);
  const threadIdRef = useRef<string | undefined>(undefined);
  const setError = useCallback((value: string | null) => {
    setErrorState(value);
  }, []);

  useEffect(() => {
    const stored = readStoredAgentThreadId();
    if (!stored) return;
    threadIdRef.current = stored;
    setThreadId(stored);
  }, []);
  const refreshUsage = useCallback(async () => {
    const threadId = threadIdRef.current;
    if (!threadId || threadId.startsWith("__LOCALID")) return;
    const state = await client.threads.getState<{
      messages?: LangChainMessage[];
    }>(threadId);
    setUsage(readTokenUsageFromMessages(state.values.messages ?? []));
  }, [client]);

  const runtime = useLangGraphRuntime({
    unstable_allowCancellation: true,
    stream,
    adapters: { attachments, speech, dictation },
    threadId,
    onThreadIdChange: (nextThreadId) => {
      threadIdRef.current = nextThreadId;
      setThreadId(nextThreadId);
      if (nextThreadId) writeStoredAgentThreadId(nextThreadId);
    },
    unstable_threadListAdapter: threadListAdapter,
    eventHandlers: {
      onMessageChunk: (chunk) => {
        const nextUsage = readTokenUsageFromMessages([chunk]);
        if (nextUsage) setUsage(nextUsage);
      },
      onValues: (values) => {
        const nextUsage = readTokenUsageFromGraphPayload(values);
        if (nextUsage) setUsage(nextUsage);
      },
      onUpdates: (updates) => {
        const nextUsage = readTokenUsageFromGraphPayload(updates);
        if (nextUsage) setUsage(nextUsage);
      },
      onError: async (runError) => {
        setErrorState(formatRunError(runError));
        const threadId = threadIdRef.current;
        if (!threadId) return;
        const state = await client.threads.getState(threadId);
        const taskError = state.tasks
          .map((task) => task.error)
          .find((value) => typeof value === "string" && value.trim());
        if (typeof taskError === "string") setErrorState(taskError);
      },
    },
    getCheckpointId: async (externalId, parentMessages) => {
      const history = await client.threads.getHistory(externalId, {
        limit: 100,
      });
      const match = history.find((state) => {
        const messages = (
          state.values as { messages?: unknown } | undefined
        )?.messages;
        return Array.isArray(messages) && messages.length === parentMessages.length;
      });
      if (match?.checkpoint?.checkpoint_id) return match.checkpoint.checkpoint_id;
      const state = await client.threads.getState(externalId);
      return state.checkpoint?.checkpoint_id ?? null;
    },
    create: async () => {
      setUsage(null);
      const { thread_id } = await client.threads.create();
      return { externalId: thread_id };
    },
    load: async (externalId) => {
      const state = await client.threads.getState<{
        messages: LangChainMessage[];
      }>(externalId);
      const messages = normalizeLangGraphReasoning(
        state.values.messages ?? [],
      );
      setUsage(readTokenUsageFromMessages(messages));
      return {
        messages,
        interrupts: state.tasks.flatMap((task) => task.interrupts ?? []),
      };
    },
    delete: async (externalId) => {
      await client.threads.delete(externalId);
    },
  });

  const runError = useMemo(
    () => ({ error, setError, usage, refreshUsage }),
    [error, setError, usage, refreshUsage],
  );

  return (
    <AgentRunErrorContext.Provider value={runError}>
      <AssistantRuntimeProvider runtime={runtime}>
        {children}
      </AssistantRuntimeProvider>
    </AgentRunErrorContext.Provider>
  );
}
