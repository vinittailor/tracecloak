import { test, describe } from 'node:test';
import assert from 'node:assert';
import { TraceCloakCodeActionProvider } from './codeActions.js';
import { diagnosticMetadataMap } from './diagnostics.js';

describe('TraceCloak CodeActionProvider Tests', () => {
  const provider = new TraceCloakCodeActionProvider();

  test('provides QuickFix actions for TraceCloak diagnostics', () => {
    const mockDocument: any = {
      fileName: 'src/payment.ts',
      lineAt: () => ({ text: 'const key = "sk_live_EXAMPLE89012345678901234";' }),
    };

    const mockRange: any = {
      start: { line: 0, character: 13 },
      end: { line: 0, character: 45 },
    };

    const mockDiagnostic: any = {
      source: 'TraceCloak',
      code: 'CWE-798',
      range: mockRange,
      message: 'Hardcoded secret',
    };

    diagnosticMetadataMap.set(mockDiagnostic, {
      ruleId: 'stripe-secret-key',
      ruleName: 'Stripe Secret Key',
      category: 'payment',
      severity: 'high',
      confidence: 'confirmed',
      cwe: 'CWE-798',
      line: 0,
      character: 13,
      length: 32,
      preview: 'sk_live_****1234',
      variableName: 'stripeKey',
      suggestedEnvKey: 'STRIPE_SECRET_KEY',
      raw: 'sk_live_EXAMPLE89012345678901234',
    });

    const mockContext: any = {
      diagnostics: [mockDiagnostic],
    };

    const actions = provider.provideCodeActions(mockDocument, mockRange, mockContext);

    assert.strictEqual(actions.length, 3);
    // Action 1: Extract to .env
    assert.strictEqual(actions[0].title, 'TraceCloak: Extract to .env as STRIPE_SECRET_KEY');
    assert.strictEqual(actions[0].command?.command, 'tracecloak.executeExtractToEnv');
    assert.strictEqual(actions[0].isPreferred, true);

    // Action 2: Allowlist
    assert.strictEqual(actions[1].title, 'TraceCloak: Mark as not a secret (Allowlist false positive)');
    assert.strictEqual(actions[1].command?.command, 'tracecloak.ignoreFalsePositive');

    // Action 3: Turn off file checking (never the default fix)
    assert.strictEqual(actions[2].title, 'TraceCloak: Turn off file checking');
    assert.strictEqual(actions[2].command?.command, 'tracecloak.turnOffFileCheck');
    assert.ok(!actions[2].isPreferred);
  });

  test('ignores non-TraceCloak diagnostics', () => {
    const mockDocument: any = { fileName: 'src/index.ts' };
    const mockRange: any = {};
    const foreignDiagnostic: any = {
      source: 'eslint',
      message: 'Unused variable',
    };

    const mockContext: any = {
      diagnostics: [foreignDiagnostic],
    };

    const actions = provider.provideCodeActions(mockDocument, mockRange, mockContext);
    assert.strictEqual(actions.length, 0);
  });
});

