import { describe, expect, test } from 'vitest';
import { dayRange } from './operations';

describe('dayRange', () => {
  test('covers whole local days and keeps the other filters', () => {
    const r = dayRange({ from: '2026-11-25', to: '2026-11-30', type: 'flood' });
    expect(r.type).toBe('flood');
    expect(new Date(r.from).getTime()).toBe(new Date(2026, 10, 25).getTime());
    expect(new Date(r.to).getTime()).toBe(new Date(2026, 11, 1).getTime() - 1);
    expect(dayRange({ from: '', to: '' })).toEqual({ from: '', to: '' });
  });
});
