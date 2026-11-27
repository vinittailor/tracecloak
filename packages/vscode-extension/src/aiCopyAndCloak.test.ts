import { test, describe } from 'node:test';
import assert from 'node:assert';
import { RedactionEngine } from '@tracecloak/core';
import { redactForAiChat } from './aiCopy.js';
import { findEnvValueRanges, isCloakableEnvFile } from './envCloak.js';

describe('Copy AI-Safe & Visual .env Cloak Tests', () => {
  test('redactForAiChat follows active engine mode by default and honors explicit override', () => {
    const engine = new RedactionEngine({
      defaultMode: 'partial',
      sensitiveKeys: ['xyz_key'],
    });
    const input = 'const key = "sk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890";\n{"xyz_key": "keyss here"}';

    // Default 'follow' uses engine's partial mode
    const partialRes = redactForAiChat(input, engine);
    assert.ok(partialRes.redactedCount >= 2);
    assert.ok(partialRes.maskedText.includes('sk_live_****7890'));
    assert.strictEqual(partialRes.maskedText.includes('keyss here'), false);

    // Explicit 'full' override enforces 0% overlap
    const fullRes = redactForAiChat(input, engine, 'full');
    assert.strictEqual(fullRes.maskedText.includes('sk_live_'), false);
    assert.strictEqual(fullRes.maskedText.includes('7890'), false);
  });

  test('isCloakableEnvFile matches .env variants and local.properties', () => {
    assert.strictEqual(isCloakableEnvFile('/proj/.env'), true);
    assert.strictEqual(isCloakableEnvFile('C:\\proj\\.env.local'), true);
    assert.strictEqual(isCloakableEnvFile('/proj/android/local.properties'), true);
    assert.strictEqual(isCloakableEnvFile('/proj/src/index.ts'), false);
  });

  test('findEnvValueRanges extracts value ranges and skips comments/empty values', () => {
    const content = [
      '# Database',
      'DB_PASS=supersecret123',
      'EMPTY_KEY=',
      'STRIPE_KEY = "sk_live_abc"',
    ].join('\n');

    const ranges = findEnvValueRanges(content);
    assert.strictEqual(ranges.length, 2);
    assert.deepStrictEqual(ranges[0], { line: 1, startChar: 8, endChar: 22 });
    assert.deepStrictEqual(ranges[1], { line: 3, startChar: 13, endChar: 26 });
  });
});
