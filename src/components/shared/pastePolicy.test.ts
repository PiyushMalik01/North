import { describe, expect, it, vi } from 'vitest';
import { refusePaste } from './pastePolicy';

function fakeEvent(text: string, key: 'clipboardData' | 'dataTransfer') {
  return {
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
    [key]: { getData: () => text } as unknown as DataTransfer,
  };
}

describe('refusePaste', () => {
  it('stops a paste and reports its length', () => {
    const e = fakeEvent('hello', 'clipboardData');
    const seen = vi.fn();
    refusePaste(e, seen);
    expect(e.preventDefault).toHaveBeenCalled();
    expect(e.stopPropagation).toHaveBeenCalled();
    expect(seen).toHaveBeenCalledWith(5);
  });

  it('stops a drop and reports its length', () => {
    const seen = vi.fn();
    refusePaste(fakeEvent('abc', 'dataTransfer'), seen);
    expect(seen).toHaveBeenCalledWith(3);
  });

  it('reports zero when there is no data', () => {
    const seen = vi.fn();
    refusePaste({ preventDefault: vi.fn(), stopPropagation: vi.fn() }, seen);
    expect(seen).toHaveBeenCalledWith(0);
  });
});
