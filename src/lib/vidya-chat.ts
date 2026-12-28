type Turn = {
  role: string;
  content: string;
  citations?: Array<{ id: string; title?: string; chapter?: string }>;
  actions?: Array<{ type?: string; label: string; href: string }>;
};

/** The talk so far, as the server wants it. Very long ones are shortened. */
export function conversationPayload(messages: Turn[]) {
  const rows = messages.filter(m => m.role === "user" || m.role === "assistant")
    .map(m => ({
      role: m.role,
      content: String(m.content || ""),
      ...(Array.isArray(m.citations) && m.citations.length ? { citations: m.citations } : {}),
    }));
  if (rows.reduce((sum, m) => sum + m.content.length, 0) <= 120000) return rows;
  const limit = Math.max(1, Math.floor(120000 / Math.max(1, rows.length)));
  return rows.map(m => ({ ...m, content: m.content.length > limit
    ? `${m.content.slice(0, Math.floor(limit * 0.7))}\n[Earlier message shortened]\n${m.content.slice(-Math.max(1, Math.floor(limit * 0.3)))}` : m.content }));
}

export type VidyaReply = {
  message?: string;
  citations?: Turn["citations"];
  actions?: Turn["actions"];
};

/**
 * Reads a streamed Vidya reply (?stream=1): calls onText with the text so far,
 * returns the final payload. Plain JSON (older servers) is returned as is.
 */
export async function readVidyaReply(response: Response, onText: (text: string) => void): Promise<VidyaReply> {
  const type = response.headers.get("content-type") || "";
  if (!type.includes("text/event-stream") || !response.body) return response.json();
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (value) buffer += decoder.decode(value, { stream: true });
    let end;
    while ((end = buffer.indexOf("\n\n")) >= 0) {
      const block = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      const event = /^event: (.+)$/m.exec(block)?.[1];
      const raw = /^data: (.*)$/m.exec(block)?.[1];
      if (!event || raw === undefined) continue;
      const data = JSON.parse(raw);
      if (event === "delta") {
        text += String(data.text || "");
        onText(text);
      } else if (event === "reset") {
        text = "";
        onText("");
      } else if (event === "done") {
        return data;
      } else if (event === "error") {
        throw new Error(String(data.message || "Vidya request failed"));
      }
    }
    if (done) break;
  }
  throw new Error("The reply was interrupted. Please try again.");
}
