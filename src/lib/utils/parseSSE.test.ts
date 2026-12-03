import { describe, it, expect } from 'vitest';
import { readSSE, type SSEFrame } from './parseSSE';

function streamOf(chunks: string[]): ReadableStream<Uint8Array> {
  const enc = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const c of chunks) controller.enqueue(enc.encode(c));
      controller.close();
    },
  });
}

async function frames(chunks: string[]): Promise<SSEFrame[]> {
  const out: SSEFrame[] = [];
  await readSSE(streamOf(chunks), (f) => out.push(f));
  return out;
}

describe('readSSE', () => {
  it('joins a line that is split across reads', async () => {
    const out = await frames(['data: {"content":"he', 'llo"}\n\ndata: {"content":" you"}\n\n']);
    expect(out.map((f) => f.content)).toEqual(['hello', ' you']);
  });

  it('skips [DONE] and lines that are not JSON', async () => {
    const out = await frames(['data: {"content":"a"}\n', 'data: nope\n', ': ping\n', 'data: [DONE]\n']);
    expect(out).toEqual([{ content: 'a' }]);
  });

  it('passes error frames through and keeps a last line with no newline', async () => {
    const out = await frames(['data: {"error":"boom"}\ndata: {"content":"z"}']);
    expect(out).toEqual([{ error: 'boom' }, { content: 'z' }]);
  });
});
