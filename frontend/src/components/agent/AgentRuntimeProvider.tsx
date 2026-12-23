"use client";

import { useMemo, type ReactNode } from "react";
import {
  AssistantRuntimeProvider,
  SimpleImageAttachmentAdapter,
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

export function AgentRuntimeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const client = useMemo(() => createLangGraphClient(), []);
  const stream = useMemo(
    () =>
      unstable_createLangGraphStream({
        client,
        assistantId: LANGGRAPH_ASSISTANT_ID,
      }),
    [client],
  );

  const attachments = useMemo(() => new SimpleImageAttachmentAdapter(), []);

  const runtime = useLangGraphRuntime({
    unstable_allowCancellation: true,
    stream,
    adapters: { attachments },
    create: async () => {
      const { thread_id } = await client.threads.create();
      return { externalId: thread_id };
    },
    load: async (externalId) => {
      const state = await client.threads.getState<{
        messages: LangChainMessage[];
      }>(externalId);
      return {
        messages: state.values.messages ?? [],
        interrupts: state.tasks.flatMap((task) => task.interrupts ?? []),
      };
    },
    delete: async (externalId) => {
      await client.threads.delete(externalId);
    },
  });

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      {children}
    </AssistantRuntimeProvider>
  );
}
