// The Parent Area holds the difficulty settings and progress reports, so a
// child must not be able to get in. There is no built-in PIN: the parent
// chooses one, and setting or resetting it is behind a grown-up question that
// a Primary 1 child cannot answer (two-digit × one-digit multiplication).

const PIN_KEY = 'tama-tama-parent-pin';

export const PIN_LENGTH = 4;
/** Wrong PINs in a row before the keypad pauses. */
export const MAX_PIN_TRIES = 3;
export const PIN_LOCKOUT_MS = 30_000;

export interface AdultQuestion {
  text: string;
  answer: number;
}

/** A sum well beyond P1 (e.g. 17 × 8), different every time. */
export function adultQuestion(rng: () => number = Math.random): AdultQuestion {
  const a = 13 + Math.floor(rng() * 7); // 13–19
  const b = 6 + Math.floor(rng() * 4);  // 6–9
  return { text: `${a} × ${b}`, answer: a * b };
}

export function isValidPin(pin: string): boolean {
  return new RegExp(`^\\d{${PIN_LENGTH}}$`).test(pin);
}

export function getParentPin(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const pin = localStorage.getItem(PIN_KEY);
    return pin && isValidPin(pin) ? pin : null;
  } catch {
    return null;
  }
}

export function setParentPin(pin: string): void {
  if (!isValidPin(pin)) throw new Error('PIN must be 4 digits');
  localStorage.setItem(PIN_KEY, pin);
}
