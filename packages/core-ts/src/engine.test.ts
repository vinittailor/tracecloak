import { test, describe } from 'node:test';
import assert from 'node:assert';
import { RedactionEngine } from './engine.js';
import { calculateShannonEntropy } from './entropy.js';

describe('RedactionEngine Unit Tests', () => {
  const engine = new RedactionEngine({
    defaultMode: 'partial',
  });

  describe('Pattern Detection', () => {
    test('redacts Stripe live secret key in logs', () => {
      const log = 'Failed charge with key: sk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890 status=400';
      const result = engine.redact(log);

      assert.strictEqual(result.redactedCount, 1);
      assert.ok(result.text.includes('sk_live_****7890'));
      assert.strictEqual(result.text.includes('51Hc29KJ8f3ks9fQ2ABCDEF12'), false);
      assert.strictEqual(result.events[0].ruleId, 'stripe-secret-key');
    });

    test('redacts AWS Access Key ID', () => {
      const log = 'Connecting to S3 with access key AKIAIOSFODNN7EXAMPLE...';
      const result = engine.redact(log);

      assert.strictEqual(result.redactedCount, 1);
      assert.ok(result.text.includes('AKIA****MPLE'));
      assert.strictEqual(result.text.includes('IOSFODNN7EXA'), false);
      assert.strictEqual(result.events[0].ruleId, 'aws-access-key-id');
    });

    test('redacts GitHub Personal Access Token', () => {
      const log = 'git push https://ghp_16C7e42F292c6912E7710c838347Ae178B4a@github.com/repo.git';
      const result = engine.redact(log);

      assert.strictEqual(result.redactedCount, 1);
      assert.ok(result.text.includes('ghp_****8B4a'));
      assert.strictEqual(result.text.includes('16C7e42F292c6912E7710c838347Ae17'), false);
      assert.strictEqual(result.events[0].ruleId, 'github-pat');
    });

    test('redacts Slack Bot Token', () => {
      const log = 'Post message token: xoxb-123456789012-123456789012-abcdefghijklmnopqrstuvwx';
      const result = engine.redact(log);

      assert.strictEqual(result.redactedCount, 1);
      assert.ok(result.text.includes('xoxb-****uvwx'));
      assert.strictEqual(result.text.includes('abcdefghijklmnop'), false);
      assert.strictEqual(result.events[0].ruleId, 'slack-bot-token');
    });

    test('redacts Database Connection URL with embedded credentials', () => {
      const log = 'Connecting to postgres://admin:superSecretPass123@db.prod.internal:5432/app_db';
      const result = engine.redact(log);

      assert.strictEqual(result.redactedCount, 1);
      assert.strictEqual(result.text.includes('superSecretPass123'), false);
      assert.strictEqual(result.events[0].ruleId, 'database-connection-url');
    });

    test('redacts PEM Private Key Blocks', () => {
      const key = `-----BEGIN RSA PRIVATE KEY-----
MIIEowIBAAKCAQEA04m29fk3j92k3fkj2039fk0239fk2039fk0293fk0293fk0293fk
-----END RSA PRIVATE KEY-----`;
      const result = engine.redact(`Loaded certificate:\n${key}`);

      assert.strictEqual(result.redactedCount, 1);
      assert.strictEqual(result.text.includes('MIIEowIBAAKCAQEA04m'), false);
      assert.strictEqual(result.events[0].ruleId, 'private-key-block');
    });

    test('redacts Generic API Key assignment without removing variable name', () => {
      const log = 'apiKey = "a8f9c0e2d4b6a8f9c0e2d4b6a8f9"';
      const result = engine.redact(log);

      assert.strictEqual(result.redactedCount, 1);
      assert.ok(result.text.startsWith('apiKey = "'));
      assert.strictEqual(result.text.includes('a8f9c0e2d4b6a8f9c0e2d4b6a8f9'), false);
    });
  });

  describe('Exact Match (from .env / user-marked secrets)', () => {
    test('redacts exact match secrets added dynamically', () => {
      const customEngine = new RedactionEngine({ defaultMode: 'partial' });
      customEngine.addExactMatches(['CUSTOM_TOP_SECRET_AUTH_VALUE_42']);

      const log = 'Debug auth header: Bearer CUSTOM_TOP_SECRET_AUTH_VALUE_42';
      const result = customEngine.redact(log);

      assert.strictEqual(result.redactedCount, 1);
      assert.strictEqual(result.text.includes('CUSTOM_TOP_SECRET_AUTH_VALUE_42'), false);
      assert.strictEqual(result.events[0].ruleId, 'exact-match');
    });
  });

  describe('3-State Masking Modes & Toggling', () => {
    test('respects off mode (no redaction)', () => {
      const log = 'Secret: sk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890';
      const result = engine.redact(log, { mode: 'off' });

      assert.strictEqual(result.redactedCount, 0);
      assert.strictEqual(result.text, log);
    });

    test('respects full mode (shape-preserving mask)', () => {
      const log = 'Key: sk_live_51Hc29KJ8f3ks9fQ2';
      const result = engine.redact(log, { mode: 'full' });

      assert.strictEqual(result.redactedCount, 1);
      assert.strictEqual(result.text, 'Key: aa_aaaa_00aa00aa0a0aa0aa0');
    });

    test('cycles modes correctly (off -> partial -> full -> off)', () => {
      const e = new RedactionEngine({ defaultMode: 'off' });
      assert.strictEqual(e.getMode(), 'off');
      assert.strictEqual(e.cycleMode(), 'partial');
      assert.strictEqual(e.cycleMode(), 'full');
      assert.strictEqual(e.cycleMode(), 'off');
    });
  });

  describe('Shannon Entropy & False Positive Corpus', () => {
    test('does not flag standard UUIDs as secrets', () => {
      const uuidLog = 'User id: 123e4567-e89b-12d3-a456-426614174000 created successfully';
      const result = engine.redact(uuidLog);

      assert.strictEqual(result.redactedCount, 0);
      assert.strictEqual(result.text, uuidLog);
    });

    test('does not flag standard plain text words or code identifiers', () => {
      const codeLog = 'Calling getAuthenticationTokenWithRetries() for service';
      const result = engine.redact(codeLog);

      assert.strictEqual(result.redactedCount, 0);
    });

    test('does not flag CLI flags like --dart-define=TRACECLOAK_MODE=full', () => {
      const res = engine.redact('flutter run --dart-define=TRACECLOAK_MODE=full');
      assert.strictEqual(res.redactedCount, 0);
    });

    test('does not flag sha512 SRI integrity hashes', () => {
      const res = engine.redact(
        "resolution: {integrity: 'sha512-fNAJwnA/nZ2jz31kxR/AqRaUT8e1U2ydyIukDnYdstOw9pfOOUQlBj2QygG2F76ZpMP2eMztiJvAiFMu7'}"
      );
      assert.strictEqual(res.redactedCount, 0);
    });

    test('flags high-entropy random base64 secret via entropy fallback', () => {
      // 32-byte high entropy random string
      const randomSecret = 'qK9zW1xL8mP3vR6tY4bN7cQ2jF5hG0sD';
      const entropy = calculateShannonEntropy(randomSecret);
      assert.ok(entropy >= 4.2);

      const log = `Authorization token: ${randomSecret}`;
      const result = engine.redact(log);

      assert.strictEqual(result.redactedCount, 1);
      assert.strictEqual(result.text.includes(randomSecret), false);
    });
  });

  describe('Threat Model & Zero-Custody Verification', () => {
    test('ZERO CUSTODY: events NEVER contain the raw secret string', () => {
      const secret = 'sk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890';
      const result = engine.redact(`Log message with ${secret}`);

      for (const event of result.events) {
        // Assert raw secret is not stored on any field of the event
        const json = JSON.stringify(event);
        assert.strictEqual(json.includes(secret), false, 'Raw secret leaked into RedactionEvent object!');
        assert.strictEqual((event as any).raw, undefined);
      }
    });
  });

  describe('Custom sensitiveKeys & Expanded Rules', () => {
    test('masks custom sensitiveKeys in JSON and key=value strings', () => {
      const customEngine = new RedactionEngine({
        sensitiveKeys: ['xyz_key', 'mpin'],
      });

      const res = customEngine.redact('{"xyz_key": "keyss here", "mpin": "4321", "ok": true}');
      assert.strictEqual(res.text.includes('keyss here'), false);
      assert.strictEqual(res.text.includes('4321'), false);
      assert.strictEqual(res.text.includes('"ok": true'), true);

      customEngine.clearSensitiveKeys();
      const afterClear = customEngine.redact('{"xyz_key": "keyss here"}');
      assert.strictEqual(afterClear.text.includes('keyss here'), true);
    });

    test('masks pass, otp, Bearer, and Google/Anthropic keys', () => {
      const log =
        'login pass=myPass99 otp=482910 auth="Bearer shortTok" gcp=AIzaSyDummyKey1234567890abcdefghijklmno';
      const res = engine.redact(log);
      assert.strictEqual(res.text.includes('myPass99'), false);
      assert.strictEqual(res.text.includes('482910'), false);
      assert.strictEqual(res.text.includes('shortTok'), false);
      assert.strictEqual(res.text.includes('AIzaSyDummyKey1234567890abcdefghijklmno'), false);
    });
  });
});

