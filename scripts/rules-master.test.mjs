import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';

const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));

// Every rule any package had before the lists were merged (0.1.5). Removing an
// id here means a package stops detecting something.
const ALL_IDS = [
  'stripe-secret-key', 'stripe-restricted-key', 'stripe-publishable-key', 'stripe-test-key',
  'aws-access-key-id', 'aws-secret-access-key', 'google-api-key', 'anthropic-api-key', 'openai-api-key',
  'github-pat', 'github-oauth-token', 'github-fine-grained-pat',
  'slack-bot-token', 'slack-user-token', 'slack-token',
  'jwt-token', 'private-key-block', 'database-connection-url', 'url-credentials',
  'generic-api-key-assignment', 'auth-header-value', 'sensitive-query-param', 'keyword-assignment',
];

test('contains every rule id from every package, once', () => {
  const ids = read('rules/default-rules.json').rules.map((r) => r.id);
  assert.deepStrictEqual([...ids].sort(), [...ALL_IDS].sort());
});

test('every rule has match and noMatch examples', () => {
  for (const rule of read('rules/default-rules.json').rules) {
    assert.ok(rule.examples?.match?.length >= 1, `${rule.id} needs a match example`);
    assert.ok(rule.examples?.noMatch?.length >= 1, `${rule.id} needs a noMatch example`);
  }
});

test('examples behave in JS for the base pattern and the TS override', () => {
  for (const rule of read('rules/default-rules.json').rules) {
    for (const pattern of new Set([rule.regex, rule.dialects?.ts ?? rule.regex])) {
      const regex = new RegExp(pattern, rule.flags ?? '');
      for (const text of rule.examples.match) assert.match(text, regex, `${rule.id} must match`);
      for (const text of rule.examples.noMatch) assert.doesNotMatch(text, regex, `${rule.id} must not match`);
    }
  }
});

test('vectors file is well formed', () => {
  const vectors = read('rules/test-vectors.json');
  assert.ok(vectors.filter((v) => v.isSecret).length >= 20);
  assert.ok(vectors.filter((v) => !v.isSecret).length >= 24);
  for (const v of vectors) {
    assert.deepStrictEqual(Object.keys(v).sort(), ['description', 'isSecret', 'text']);
    assert.strictEqual(typeof v.isSecret, 'boolean');
  }
  assert.strictEqual(new Set(vectors.map((v) => v.description)).size, vectors.length, 'descriptions are unique');
});
