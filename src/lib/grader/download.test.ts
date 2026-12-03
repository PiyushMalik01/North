import { describe, expect, it } from 'vitest';
import { downloadFileName } from './download';

describe('downloadFileName', () => {
  it.each([
    ['javascript', 'sum-array.js'],
    ['python', 'sum-array.py'],
    ['java', 'sum-array.java'],
    ['c', 'sum-array.c'],
    ['cpp', 'sum-array.cpp'],
  ] as const)('%s -> %s', (language, name) => {
    expect(downloadFileName('sum-array', language)).toBe(name);
  });
});
