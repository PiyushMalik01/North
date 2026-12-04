export interface SSEFrame {
  content?: string;
  error?: string;
  /** Nor's mode, sent once at the start of the stream. */
  mode?: string;
}

function frameOf(line: string): SSEFrame | null {
  if (!line.startsWith('data: ')) return null;
  const payload = line.slice(6).trim();
  if (payload === '[DONE]') return null;
  try {
    return JSON.parse(payload) as SSEFrame;
  } catch {
    // A malformed frame is not worth killing the stream over.
    return null;
  }
}

/**
 * Read an AI chat response body (`data: {"content": "..."}` lines) and hand
 * each parsed frame to `onFrame`. A line split across reads is held until it
 * is whole; `[DONE]` and lines that are not JSON are skipped.
 */
export async function readSSE(
  body: ReadableStream<Uint8Array>,
  onFrame: (frame: SSEFrame) => void
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      const frame = frameOf(line);
      if (frame) onFrame(frame);
    }
  }
  const last = frameOf(buffer + decoder.decode());
  if (last) onFrame(last);
}
