import { describe, expect, test } from 'vitest';
import { adultQuestion, isValidPin } from '../lib/parent-lock';
import { seededRng } from '../lib/p1-session';

describe('Parent Area lock', () => {
  test('the grown-up question is always beyond Primary 1 (a teen number × 6–9)', () => {
    const rng = seededRng(3);
    for (let i = 0; i < 200; i++) {
      const q = adultQuestion(rng);
      const [a, b] = q.text.split(' × ').map(Number);
      expect(a).toBeGreaterThanOrEqual(13);
      expect(a).toBeLessThanOrEqual(19);
      expect(b).toBeGreaterThanOrEqual(6);
      expect(b).toBeLessThanOrEqual(9);
      expect(q.answer).toBe(a * b);
      expect(q.answer).toBeGreaterThan(70);
    }
  });

  test('a PIN is exactly four digits', () => {
    expect(isValidPin('0420')).toBe(true);
    expect(isValidPin('123')).toBe(false);
    expect(isValidPin('12345')).toBe(false);
    expect(isValidPin('12a4')).toBe(false);
  });

  test('there is no built-in PIN anywhere in the app', async () => {
    const { readFileSync } = await import('node:fs');
    const page = readFileSync('app/parent/page.tsx', 'utf8');
    expect(page).not.toMatch(/Default PIN|'1234'/);
  });
});
