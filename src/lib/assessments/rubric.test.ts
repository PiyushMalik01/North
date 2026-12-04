import { beforeEach, describe, expect, it, vi } from 'vitest';

const ai = vi.hoisted(() => ({ isAIConnected: vi.fn(), createJsonCompletion: vi.fn() }));
vi.mock('@/lib/ai/openai-client', () => ai);

import { scoreReasoning } from '@/lib/assessments/rubric';

const input = { prompt: 'Why?', rubric: ['a', 'b'], answer: 'because' };
const reply = (v: unknown) => ai.createJsonCompletion.mockResolvedValue(JSON.stringify(v));

describe('scoreReasoning', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    ai.isAIConnected.mockResolvedValue(true);
  });

  it('does not expand $ patterns in rubric text', async () => {
    reply({ scorePercent: 1, confidence: 1, feedback: 'x' });
    await scoreReasoning({ ...input, rubric: ['costs $& and $1'] });
    expect(ai.createJsonCompletion.mock.calls[0][0]).toContain('1. costs $& and $1');
  });

  it('parses a valid verdict and keeps the answer in the user message only', async () => {
    reply({ scorePercent: 80, confidence: 0.9, feedback: 'Good.' });
    expect(await scoreReasoning(input)).toEqual({
      scorePercent: 80,
      confidence: 0.9,
      feedback: 'Good.',
    });
    const [system, user] = ai.createJsonCompletion.mock.calls[0];
    expect(system).toContain('1. a');
    expect(system).not.toContain('because');
    // The answer sits between two copies of a fence that changes on every call.
    expect(user).toMatch(/(=== [0-9a-f-]{36} ===)\nbecause\n\1$/);
  });

  it('returns null for malformed JSON', async () => {
    ai.createJsonCompletion.mockResolvedValue('not json');
    expect(await scoreReasoning(input)).toBeNull();
  });

  it.each([
    { scorePercent: 101, confidence: 0.5, feedback: 'x' },
    { scorePercent: 50.5, confidence: 0.5, feedback: 'x' },
    { scorePercent: 50, confidence: 1.5, feedback: 'x' },
    { scorePercent: 50, confidence: 0.5, feedback: 'x'.repeat(601) },
  ])('returns null for out-of-range output %#', async (v) => {
    reply(v);
    expect(await scoreReasoning(input)).toBeNull();
  });

  it('returns null when the provider throws', async () => {
    ai.createJsonCompletion.mockRejectedValue(new Error('boom'));
    expect(await scoreReasoning(input)).toBeNull();
  });

  it('returns null when the AI is not connected', async () => {
    ai.isAIConnected.mockResolvedValue(false);
    expect(await scoreReasoning(input)).toBeNull();
    expect(ai.createJsonCompletion).not.toHaveBeenCalled();
  });
});
