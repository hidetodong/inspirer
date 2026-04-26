import type { InputType } from './schema/fields.js';

const TERMINAL = /[.!?。！？]$/;

export function detectInputType(raw: string): InputType {
  const text = raw.trim();
  if (TERMINAL.test(text)) return 'sentence';

  const words = text.split(/\s+/).filter(Boolean);
  if (words.length >= 6) return 'sentence';
  if (words.length >= 2) return 'phrase';
  return 'word';
}
