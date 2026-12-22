"use client";

import type { ReactNode } from "react";
import {
  AssistantRuntimeProvider,
  useLocalRuntime,
  type ChatModelAdapter,
} from "@assistant-ui/react";

const agentModelAdapter: ChatModelAdapter = {
  async run() {
    throw new Error("Agent backend is not configured");
  },
};

export function AgentRuntimeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const runtime = useLocalRuntime(agentModelAdapter);
  return (
    <AssistantRuntimeProvider runtime={runtime}>
      {children}
    </AssistantRuntimeProvider>
  );
}
