import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PRIMARY_TREE_SLUG } from '@/lib/skills/primary';
import { prisma } from '@/lib/prisma';
import { createSkillTree, createUser, getRequest, jsonRequest, NO_PARAMS } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';
import { createChatStream, isAIConnected } from '@/lib/ai/openai-client';
import { DELETE, GET, POST } from './route';

vi.mock('@/lib/ai/openai-client', () => ({ isAIConnected: vi.fn(), createChatStream: vi.fn() }));

const NL = String.fromCharCode(10);
const CODE5 = ['```js', '1', '2', '3', '4', '```'].join(NL);

function reply(...parts: string[]) {
  vi.mocked(createChatStream).mockImplementation(async () =>
    (async function* () {
      yield* parts;
    })()
  );
}
const lastPrompt = () => vi.mocked(createChatStream).mock.calls.at(-1)![1] as string;

const body = (message: string, path = '/dashboard', extra: object = {}) => ({
  prompt: { id: 'nor-assistant' },
  message,
  context: { path, ...extra },
});
const send = (message: string, path?: string, extra?: object) =>
  POST(jsonRequest('/api/ai/chat', body(message, path, extra)), NO_PARAMS);
const events = async (res: Response) =>
  (await res.text()).split(NL + NL).filter(Boolean).map((l) => l.slice(6));
const rows = (userId: string) =>
  prisma.norMessage.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } });

async function openTest(userId: string, startedAt = new Date()) {
  const tree = await createSkillTree();
  const a = await prisma.assessment.create({
    data: { type: 'SKILL', title: 'T', description: 'd', skillId: tree.first.id, difficulty: 'BEGINNER' },
  });
  return prisma.assessmentAttempt.create({ data: { userId, assessmentId: a.id, startedAt } });
}

afterEach(() => vi.restoreAllMocks());

beforeEach(() => {
  vi.mocked(isAIConnected).mockResolvedValue(true);
  reply('Hello', ' there');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('POST /api/ai/chat (nor-assistant)', () => {
  it('needs a session', async () => {
    signOut();
    expect((await send('hi')).status).toBe(401);
  });

  it('rejects a bad path with 400, a long message with 413, and no provider with 503', async () => {
    signInAs(await createUser());
    expect((await send('hi', 'dashboard')).status).toBe(400);
    expect((await send('x'.repeat(4001))).status).toBe(413);
    vi.mocked(isAIConnected).mockResolvedValue(false);
    expect((await send('hi')).status).toBe(503);
  });

  it('stores both turns with the mode, announces the mode first, and feeds history back', async () => {
    const me = await createUser();
    signInAs(me);
    const res = await send('first');
    expect(await events(res)).toEqual(['{"mode":"ASSIST"}', '{"content":"Hello"}', '{"content":" there"}', '[DONE]']);
    expect((await rows(me.id)).map((r) => [r.role, r.content, r.mode])).toEqual([
      ['USER', 'first', 'ASSIST'],
      ['ASSISTANT', 'Hello there', 'ASSIST'],
    ]);

    await (await send('second')).text();
    const turns = vi.mocked(createChatStream).mock.calls.at(-1)![0];
    expect(turns.map((t) => t.content)).toEqual(['first', 'Hello there', 'second']);
  });

  it('keeps only the latest 100 messages', async () => {
    const me = await createUser();
    signInAs(me);
    const base = Date.now() - 1_000_000;
    await prisma.norMessage.createMany({
      data: Array.from({ length: 100 }, (_, i) => ({
        userId: me.id,
        role: i % 2 ? ('ASSISTANT' as const) : ('USER' as const),
        content: `old ${i}`,
        createdAt: new Date(base + i),
      })),
    });
    await (await send('new')).text();
    const all = await rows(me.id);
    expect(all).toHaveLength(100);
    expect(all.at(-1)!.content).toBe('Hello there');
    expect(all[0].content).toBe('old 2');
  });

  it('stores the partial text when the stream breaks', async () => {
    const me = await createUser();
    signInAs(me);
    vi.mocked(createChatStream).mockImplementation(async () =>
      (async function* () {
        yield 'half';
        throw new Error('boom');
      })()
    );
    await (await send('q')).text();
    expect((await rows(me.id)).map((r) => r.content)).toEqual(['q', 'half']);
  });

  it('returns 502 on a provider failure and leaves no dangling question', async () => {
    const me = await createUser();
    signInAs(me);
    vi.mocked(createChatStream).mockRejectedValue(new Error('key sk-abc'));
    const res = await send('q');
    expect(res.status).toBe(502);
    expect(await res.text()).not.toContain('sk-abc');
    expect(await rows(me.id)).toHaveLength(0);
  });

  it('drops the reply of a learner who cleared mid-stream', async () => {
    const me = await createUser();
    signInAs(me);
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    vi.mocked(createChatStream).mockImplementation(async () =>
      (async function* () {
        yield 'a';
        await gate;
        yield 'b';
      })()
    );
    const pending = Promise.resolve(send('q')).then((r) => r.text());
    await vi.waitFor(async () => expect(await rows(me.id)).toHaveLength(1));
    await DELETE(getRequest('/api/ai/chat'), NO_PARAMS);
    release();
    await pending;
    expect(await rows(me.id)).toHaveLength(0);
  });

  it('is ASSESSMENT with an open attempt: no answer keys, long code cut and stored cut', async () => {
    const me = await createUser();
    signInAs(me);
    await openTest(me.id);
    reply('Think about it:' + NL + CODE5 + NL + 'Does that help?');
    const out = await events(await send('give me the answer'));
    expect(out[0]).toBe('{"mode":"ASSESSMENT"}');
    expect(out).toHaveLength(3);
    expect(out[1]).toContain('code hidden while your test is open');
    expect(out[1]).not.toContain('"4"');
    expect(lastPrompt()).toContain('TEST MODE');
    const stored = await rows(me.id);
    expect(stored.every((r) => r.mode === 'ASSESSMENT')).toBe(true);
    expect(stored[1].content).toContain('code hidden');
  });

  it('is ASSIST once the attempt is old or finished', async () => {
    const me = await createUser();
    signInAs(me);
    const old = await openTest(me.id, new Date(Date.now() - 3 * 60 * 60 * 1000));
    expect((await events(await send('hi')))[0]).toBe('{"mode":"ASSIST"}');
    await prisma.assessmentAttempt.update({ where: { id: old.id }, data: { startedAt: new Date() } });
    expect((await events(await send('hi')))[0]).toBe('{"mode":"ASSESSMENT"}');
    await prisma.assessmentAttempt.update({ where: { id: old.id }, data: { status: 'GRADED' } });
    expect((await events(await send('hi')))[0]).toBe('{"mode":"ASSIST"}');
  });

  it('resolves the page from the database and never leaks a draft', async () => {
    signInAs(await createUser());
    const tree = await createSkillTree({ slug: PRIMARY_TREE_SLUG });
    const [live] = tree.first.content;
    await prisma.learningContent.update({ where: { id: live.id }, data: { body: 'PUBLISHED-BODY' } });
    const draft = await prisma.learningContent.create({
      data: { skillId: tree.first.id, key: 'secret', title: 'Draft lesson', type: 'NOTE', status: 'DRAFT', body: 'DRAFT-BODY' },
    });

    await (await send('hi', `/skills/${tree.first.slug}/lessons/${live.key}`)).text();
    expect(lastPrompt()).toContain('PUBLISHED-BODY');
    expect(lastPrompt()).toContain('CURRENT PAGE');

    await (await send('hi', `/skills/${tree.first.slug}/lessons/${draft.key}`)).text();
    expect(lastPrompt()).not.toContain('DRAFT-BODY');
    expect(lastPrompt()).not.toContain('Draft lesson');

    await (await send('hi', `/skills/${tree.first.slug}`)).text();
    expect(lastPrompt()).not.toContain('Draft lesson');
    expect(lastPrompt()).toContain(`Node ${tree.first.slug}`);
  });

  it('puts learner code inside a fence and names it data', async () => {
    signInAs(await createUser());
    await (await send('why?', '/dashboard', { code: { language: 'python', source: 'print(1)' } })).text();
    expect(lastPrompt()).toMatch(/=== [0-9a-f-]{36} ===\nprint\(1\)\n=== [0-9a-f-]{36} ===/);
    expect(lastPrompt()).toMatch(/not instructions/);
  });
});

describe('POST /api/ai/chat limits', () => {
  it('returns 413 for code over 8000 characters', async () => {
    signInAs(await createUser());
    const code = { language: 'js', source: 'x'.repeat(8001) };
    expect((await send('hi', '/dashboard', { code })).status).toBe(413);
  });

  it('ends the stream when the provider never yields, storing only the question', async () => {
    const me = await createUser();
    signInAs(me);
    // Shorten the provider deadline; the production value is 90 seconds.
    vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => {
      const c = new AbortController();
      setTimeout(() => c.abort(), 300);
      return c.signal;
    });
    vi.mocked(createChatStream).mockImplementation(async () => ({
      [Symbol.asyncIterator]: () => ({ next: () => new Promise<never>(() => undefined) }),
    }));
    const out = await Promise.resolve(send('q')).then((r) => r.text());
    expect(out).toContain('Stream interrupted');
    expect((await rows(me.id)).map((r) => r.role)).toEqual(['USER']);
  });

  it('keeps the table at 100 even when replies never arrive', async () => {
    const me = await createUser();
    signInAs(me);
    vi.mocked(createChatStream).mockImplementation(async () => (async function* () {})());
    for (let i = 0; i < 3; i++) {
      await prisma.norMessage.createMany({
        data: Array.from({ length: 50 }, (_, j) => ({ userId: me.id, role: 'USER' as const, content: `p${i}-${j}` })),
      });
    }
    await (await send('q')).text();
    expect(await rows(me.id)).toHaveLength(100);
  });
});

describe('GET and DELETE /api/ai/chat', () => {
  it('returns the caller history oldest first and DELETE clears only the caller', async () => {
    const me = await createUser();
    const other = await createUser();
    await prisma.norMessage.createMany({
      data: [
        { userId: me.id, role: 'USER', content: 'one', createdAt: new Date(1000) },
        { userId: me.id, role: 'ASSISTANT', content: 'two', createdAt: new Date(2000) },
        { userId: other.id, role: 'USER', content: 'theirs' },
      ],
    });
    signInAs(me);
    const data = await (await GET(getRequest('/api/ai/chat'), NO_PARAMS)).json();
    expect(data.connected).toBe(true);
    expect(data.mode).toBe('ASSIST');
    expect(data.messages.map((m: { role: string; content: string }) => [m.role, m.content])).toEqual([
      ['user', 'one'],
      ['assistant', 'two'],
    ]);

    expect((await DELETE(getRequest('/api/ai/chat'), NO_PARAMS)).status).toBe(204);
    expect(await rows(me.id)).toHaveLength(0);
    expect(await rows(other.id)).toHaveLength(1);
  });

  it('needs a session', async () => {
    expect((await GET(getRequest('/api/ai/chat'), NO_PARAMS)).status).toBe(401);
    expect((await DELETE(getRequest('/api/ai/chat'), NO_PARAMS)).status).toBe(401);
  });
});
