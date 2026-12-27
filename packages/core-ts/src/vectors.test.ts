import { test, describe } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RedactionEngine } from './engine.js';
import { scanTextForSecrets } from './audit.js';

interface Vector {
  text: string;
  isSecret: boolean;
  description: string;
}

// The Dart and Kotlin packages run the same file, so all three must agree.
const vectors: Vector[] = JSON.parse(
  readFileSync(join(__dirname, '../../../rules/test-vectors.json'), 'utf8')
);

describe('Shared test vectors', () => {
  const engine = new RedactionEngine({ defaultMode: 'partial' });
  const detected = (v: Vector) => engine.redact(v.text).redactedCount > 0;

  test('every secret is masked', () => {
    assert.deepStrictEqual(vectors.filter((v) => v.isSecret && !detected(v)).map((v) => v.description), []);
  });

  test('nothing else is masked', () => {
    assert.deepStrictEqual(vectors.filter((v) => !v.isSecret && detected(v)).map((v) => v.description), []);
  });
});

describe('Merged rules', () => {
  test('masks the password, not the username, when both are equal', () => {
    const { text } = new RedactionEngine().redact('GET https://admin:admin@example.com/x');
    assert.strictEqual(text, 'GET https://admin:****@example.com/x');
  });

});

// The vectors only cover log redaction. A source scan can block a commit, so
// what it reports is pinned separately.
describe('Source scan', () => {
  const audit = (line: string) => scanTextForSecrets(line, 'a.ts').map((d) => d.ruleId);

  test('reports a PEM header that starts a key', () => {
    for (const line of [
      '-----BEGIN PRIVATE KEY-----',
      'key: "-----BEGIN PRIVATE KEY-----\\nEXAMPLEkeyNotReal4m29fk3j92k3fkj"',
      '-----BEGIN PRIVATE KEY----- EXAMPLEkeyNotReal4m29fk3j92k3fkj',
    ]) {
      assert.ok(audit(line).includes('private-key-block'), line);
    }
  });

  test('ignores code and text that only mention a PEM header', () => {
    for (const line of [
      "pem.replace('-----BEGIN PRIVATE KEY-----', '')",
      "const pem = '-----BEGIN PRIVATE KEY-----\\n' +",
      'if (!s.startsWith("-----BEGIN PRIVATE KEY-----\\n")) throw e',
      'if (/-----BEGIN PRIVATE KEY-----/.test(s))',
      '// strips the -----BEGIN PRIVATE KEY----- header',
      'pem = `-----BEGIN PRIVATE KEY-----${body}`',
    ]) {
      assert.deepStrictEqual(audit(line), [], line);
    }
  });

  test('a mention of a PEM header does not mask the rest of a log', () => {
    const log = 'Error: expected -----BEGIN PRIVATE KEY----- header in key file\nRetrying in 5s';
    assert.strictEqual(new RedactionEngine().redact(log).text, log);
  });

  test('still warns about a password made of words', () => {
    for (const line of [
      'const dbPassword = "Jumping-Wolves-Quickly-Vex-Bright-Fog";',
      '"signingSecret": "Quartz_Bishop_Velvet_Jumping_Wok"',
    ]) {
      assert.deepStrictEqual(audit(line), ['high-entropy-secret'], line);
    }
  });

  test('does not report Stripe test keys as confirmed leaks', () => {
    assert.deepStrictEqual(audit('STRIPE_KEY=sk_test_yourkeyhere'), []);
  });
});
