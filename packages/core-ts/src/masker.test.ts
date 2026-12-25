import { test, describe } from 'node:test';
import assert from 'node:assert';
import { partialMask, fullMask, verifyZeroCharacterOverlap } from './masker.js';
import { DEFAULT_RULES } from './rules.js';

describe('Masker Unit Tests', () => {
  describe('partialMask', () => {
    test('masks standard stripe secret key while preserving prefix and suffix', () => {
      const secret = 'sk_live_EXAMPLEkey1239fQ2ABCDEF1234567890';
      const masked = partialMask(secret, { prefix: 'sk_live_' });
      assert.ok(masked.startsWith('sk_live_****'));
      assert.ok(masked.endsWith('7890'));
      assert.strictEqual(masked.includes('EXAMPLEkey1239fQ2ABCDEF12'), false);
    });

    test('masks standard github personal access token', () => {
      const secret = 'ghp_EXAMPLEtokenNotReal0123456789abc8B4a';
      const masked = partialMask(secret, { prefix: 'ghp_' });
      assert.ok(masked.startsWith('ghp_****'));
      assert.ok(masked.endsWith('8B4a'));
      assert.strictEqual(masked.includes('EXAMPLEtokenNotReal0123456789abc'), false);
    });

    test('masks generic long string with default preserved bounds', () => {
      const secret = 'my_super_secret_database_password_987654';
      const masked = partialMask(secret);
      assert.ok(masked.startsWith('my_s****'));
      assert.ok(masked.endsWith('7654'));
    });

    test('handles very short strings safely', () => {
      assert.strictEqual(partialMask('short'), '****');
      assert.strictEqual(partialMask(''), '');
    });
  });

  describe('fullMask & Airtight Zero Character Overlap Checklist', () => {
    test('produces shape-preserving mask matching brief example', () => {
      const secret = 'sk_live_EXAMPLEkey1239fQ2';
      const masked = fullMask(secret);
      assert.strictEqual(masked, 'aa_aaaa_aabaaaaaaa0000aa0');
      assert.strictEqual(verifyZeroCharacterOverlap(secret, masked), true);
    });

    test('guarantees zero character overlap even if secret contains placeholder chars (a, A, 0)', () => {
      const secret = 'aA0_a0A';
      const masked = fullMask(secret);
      // 'a'/'A' maps to 'b', '0' maps to '1', separators kept
      assert.strictEqual(masked, 'bb1_b1b');
      assert.strictEqual(verifyZeroCharacterOverlap(secret, masked), true);
    });

    test('AIRTIGHT CHECK: zero character overlap across EVERY rule example in default rule set', () => {
      const ruleExamples: Record<string, string[]> = {
        'stripe-secret-key': ['sk_live_EXAMPLEkey1239fQ2ABCDEF1234567890'],
        'stripe-restricted-key': ['rk_live_EXAMPLEkey1239fQ2ABCDEF1234567890'],
        'stripe-publishable-key': ['pk_live_EXAMPLEkey1239fQ2ABCDEF1234567890'],
        'aws-access-key-id': ['AKIAIOSFODNN7EXAMPLE', 'ASIAIOSFODNN7EXAMPLE'],
        'aws-secret-access-key': ['wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY'],
        'github-pat': ['ghp_EXAMPLEtokenNotReal0123456789abc8B4a'],
        'github-oauth-token': ['gho_EXAMPLEtokenNotReal0123456789abc8B4a'],
        'github-fine-grained-pat': ['github_pat_EXAMPLE110123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_abcdefg'],
        'slack-bot-token': ['xoxb-123456789012-123456789012-EXAMPLEhijklmnopqrstuvwx'],
        'slack-user-token': ['xoxp-123456789012-123456789012-EXAMPLEhijklmnopqrstuvwx'],
        'jwt-token': ['eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.EXAMPLEJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'],
        'private-key-block': ['-----BEGIN RSA PRIVATE KEY-----\nEXAMPLEkeyNotReal4m...\n-----END RSA PRIVATE KEY-----'],
        'database-connection-url': ['postgres://admin:secret123@localhost:5432/mydb'],
        'google-api-key': ['AIzaSyEXAMPLE01234567890abcdefghijklmnop'],
        'generic-api-key-assignment': ['a8f9c0e2d4b6a8f9c0e2d4b6a8f9'],
      };

      for (const rule of DEFAULT_RULES) {
        const examples = rule.examples?.match ?? ruleExamples[rule.id] ?? [];
        for (const matchExample of examples) {
          const rawToken = matchExample.replace(/^.*['"]([A-Za-z0-9_+\-.~/=]+)['"].*$/, '$1');
          const masked = fullMask(rawToken);

          assert.strictEqual(
            verifyZeroCharacterOverlap(rawToken, masked),
            true,
            `Zero character overlap failed for rule "${rule.id}" on input: "${rawToken}" (masked: "${masked}")`
          );
        }
      }
    });
  });
});

