import { Client } from "@langchain/langgraph-sdk";

/** Same-origin proxy in next.dev / Next server; override for direct LangGraph URL. */
export function createLangGraphClient(): Client {
  const apiUrl =
    process.env.NEXT_PUBLIC_LANGGRAPH_API_URL ||
    (typeof window !== "undefined"
      ? new URL("/api/langgraph", window.location.href).href
      : "http://127.0.0.1:3000/api/langgraph");
  return new Client({ apiUrl });
}

export const LANGGRAPH_ASSISTANT_ID =
  process.env.NEXT_PUBLIC_LANGGRAPH_ASSISTANT_ID || "chat";
