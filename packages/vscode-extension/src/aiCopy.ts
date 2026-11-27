import { MaskMode, RedactionEngine } from '@tracecloak/core';

export type CopyMaskMode = 'follow' | MaskMode;

/**
 * Redacts selected code, logs, or config text so it is safe to paste into AI
 * chat assistants. Uses [copyMode] when `'partial'` / `'full'` / `'off'`, or
 * follows [engine.getMode()] when `'follow'` (default).
 */
export function redactForAiChat(
  text: string,
  engine: RedactionEngine,
  copyMode: CopyMaskMode = 'follow'
): {
  maskedText: string;
  redactedCount: number;
} {
  if (!text) {
    return { maskedText: text, redactedCount: 0 };
  }
  const effectiveMode: MaskMode = copyMode === 'follow' ? engine.getMode() : copyMode;
  const result = engine.redact(text, { mode: effectiveMode });
  return {
    maskedText: result.text,
    redactedCount: result.redactedCount,
  };
}
