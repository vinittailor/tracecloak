import { test, describe } from 'node:test';
import assert from 'node:assert';
import { scanTextForSecrets, generateSuggestedEnvKey } from './audit.js';
import { parseGitLogDiff } from './gitScanner.js';

describe('Audit Layer Unit Tests', () => {
  describe('scanTextForSecrets', () => {
    test('detects hardcoded Stripe secret key with CWE-798 tag and confirmed confidence', () => {
      const code = `
import stripe from 'stripe';
const stripeClient = stripe('sk_live_EXAMPLEkey1239fQ2ABCDEF1234567890');
      `;

      const diags = scanTextForSecrets(code, 'src/payment.ts');
      assert.strictEqual(diags.length, 1);
      assert.strictEqual(diags[0].ruleId, 'stripe-secret-key');
      assert.strictEqual(diags[0].confidence, 'confirmed');
      assert.strictEqual(diags[0].severity, 'high');
      assert.strictEqual(diags[0].cwe, 'CWE-798');
      assert.strictEqual(diags[0].line, 2);
      assert.ok(diags[0].preview.startsWith('sk_live_****'));
      assert.strictEqual(diags[0].suggestedEnvKey, 'STRIPE_CLIENT');
    });

    test('distinguishes between confirmed pattern match and entropy-flagged token', () => {
      const confirmedCode = 'const key = "ghp_EXAMPLEtokenNotReal0123456789abc8B4a";';
      const confirmedDiags = scanTextForSecrets(confirmedCode, 'src/api.ts');
      assert.strictEqual(confirmedDiags[0].confidence, 'confirmed');

      const entropyCode = 'const token = "qK9zW1xL8mP3vR6tY4bN7cQ2jF5hG0sD";';
      const entropyDiags = scanTextForSecrets(entropyCode, 'src/auth.ts');
      assert.strictEqual(entropyDiags[0].confidence, 'entropy');
      assert.strictEqual(entropyDiags[0].ruleId, 'high-entropy-secret');
    });

    test('respects inline tracecloak-ignore comment', () => {
      const code = `
const apiKey = 'sk_live_EXAMPLEkey1239fQ2ABCDEF1234567890'; // tracecloak-ignore
      `;

      const diags = scanTextForSecrets(code, 'src/test.ts');
      assert.strictEqual(diags.length, 0);
    });

    test('respects false-positive allowlist option', () => {
      const secret = 'sk_live_EXAMPLEkey1239fQ2ABCDEF1234567890';
      const code = `const key = '${secret}';`;

      const diags = scanTextForSecrets(code, 'src/api.ts', {
        allowlist: [secret],
      });
      assert.strictEqual(diags.length, 0);
    });

    test('skips configuration and build artifact files', () => {
      const code = 'SECRET_KEY=sk_live_EXAMPLEkey1239fQ2ABCDEF1234567890';
      assert.strictEqual(scanTextForSecrets(code, '.env').length, 0);
      assert.strictEqual(scanTextForSecrets(code, '.env.local').length, 0);
      assert.strictEqual(scanTextForSecrets(code, 'bundle.min.js').length, 0);
      assert.strictEqual(scanTextForSecrets(code, 'mobile/.idea/workspace.xml').length, 0);
      assert.strictEqual(scanTextForSecrets(code, 'admin/ios/Runner.xcworkspace/xcshareddata/IDEWorkspaceChecks.plist').length, 0);
      assert.strictEqual(scanTextForSecrets(code, 'admin/ios/Runner.xcodeproj/project.xcworkspace/contents.xcworkspacedata').length, 0);
    });

    test('ignores PascalCase and camelCase identifiers in entropy scan', () => {
      const code = `
        <option value="AbstractAllInDirectoryConfigurationProducer" />
        <option value="JUnitTestDiscoveryConfigurationProducer" />
        onClick={OnSubmitProfileUpdate}
        <key>CFBundleShortVersionString</key>
        <key>CADisableMinimumFrameDurationOnPhone</key>
        const handler = onSubmitProfileUpdateHandler;
      `;
      const diags = scanTextForSecrets(code, 'src/MainActivity.java');
      assert.strictEqual(diags.length, 0);
    });
  });

  describe('generateSuggestedEnvKey', () => {
    test('derives clean UPPER_SNAKE_CASE from variable declaration', () => {
      assert.strictEqual(generateSuggestedEnvKey('stripe-secret-key', 'const stripeApiKey = "..."'), 'STRIPE_API_KEY');
      assert.strictEqual(generateSuggestedEnvKey('aws-access-key-id', 'final awsKey = "..."'), 'AWS_KEY');
      assert.strictEqual(generateSuggestedEnvKey('aws-access-key-id', 'no variable here'), 'AWS_ACCESS_KEY_ID');
    });
  });

  describe('Git History Scan (parseGitLogDiff)', () => {
    test('parses git diff and finds secret committed in historical commit', () => {
      const diffOutput = `
commit 4f9a12c8b1234567890abcdef1234567890abcde
Author: Alice Developer <alice@example.com>
Date:   Mon Jan 15 10:30:00 2026 -0500

    Add payment gateway integration

diff --git a/services/payment.js b/services/payment.js
index 0000000..abcdef1 100644
--- a/services/payment.js
+++ b/services/payment.js
@@ -0,0 +1,5 @@
+// Initialize Stripe client
+const stripe = require('stripe');
+const client = stripe('sk_live_EXAMPLEkey1239fQ2ABCDEF1234567890');
+module.exports = client;
      `;

      const findings = parseGitLogDiff(diffOutput);
      assert.strictEqual(findings.length, 1);
      assert.strictEqual(findings[0].commitHash, '4f9a12c8');
      assert.strictEqual(findings[0].author, 'Alice Developer <alice@example.com>');
      assert.strictEqual(findings[0].file, 'services/payment.js');
      assert.strictEqual(findings[0].line, 3);
      assert.strictEqual(findings[0].ruleId, 'stripe-secret-key');
      assert.strictEqual(findings[0].cwe, 'CWE-798');
      assert.ok(findings[0].preview.startsWith('sk_live_****'));

      // Zero custody check on GitFinding
      assert.strictEqual(JSON.stringify(findings[0]).includes('EXAMPLEkey1239fQ2ABCDEF12'), false);
    });
  });
});

