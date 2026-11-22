import { test, describe } from 'node:test';
import assert from 'node:assert';
import { RedactionEngine } from '@tracecloak/core';
import { TraceCloakDebugTracker } from './tracker.js';

describe('TraceCloakDebugTracker DAP Output Interception Tests', () => {
  const mockSession: any = {
    id: 'mock-session-id',
    name: 'Node Debug',
    type: 'node',
  };

  test('intercepts DAP OutputEvent and mutates output string in-place (partial mode)', () => {
    const engine = new RedactionEngine({ defaultMode: 'partial' });
    const tracker = new TraceCloakDebugTracker(mockSession, engine);

    const dapMessage = {
      type: 'event',
      event: 'output',
      body: {
        category: 'stdout',
        output: 'Transaction failed with key: sk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890\n',
      },
    };

    tracker.onDidSendMessage(dapMessage);

    // Verify in-place mutation of message.body.output
    assert.strictEqual(
      dapMessage.body.output.includes('51Hc29KJ8f3ks9fQ2ABCDEF12'),
      false,
      'Raw secret must not remain in output event'
    );
    assert.ok(
      dapMessage.body.output.includes('sk_live_****7890'),
      'Partial mask must replace raw secret'
    );
  });

  test('intercepts DAP OutputEvent in full shape-preserving mask mode', () => {
    const engine = new RedactionEngine({ defaultMode: 'full' });
    const tracker = new TraceCloakDebugTracker(mockSession, engine);

    const dapMessage = {
      type: 'event',
      event: 'output',
      body: {
        category: 'stdout',
        output: 'Stripe: sk_live_51Hc29KJ8f3ks9fQ2\n',
      },
    };

    tracker.onDidSendMessage(dapMessage);

    assert.strictEqual(dapMessage.body.output, 'Stripe: aa_aaaa_00aa00aa0a0aa0aa0\n');
  });

  test('does not modify non-output DAP events (e.g. stopped, initialized)', () => {
    const engine = new RedactionEngine({ defaultMode: 'partial' });
    const tracker = new TraceCloakDebugTracker(mockSession, engine);

    const stoppedEvent = {
      type: 'event',
      event: 'stopped',
      body: {
        reason: 'breakpoint',
        threadId: 1,
      },
    };

    const clone = JSON.parse(JSON.stringify(stoppedEvent));
    tracker.onDidSendMessage(stoppedEvent);

    assert.deepStrictEqual(stoppedEvent, clone);
  });

  test('does not modify output when mode is off', () => {
    const engine = new RedactionEngine({ defaultMode: 'off' });
    const tracker = new TraceCloakDebugTracker(mockSession, engine);

    const dapMessage = {
      type: 'event',
      event: 'output',
      body: {
        category: 'stdout',
        output: 'Secret key: sk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890\n',
      },
    };

    tracker.onDidSendMessage(dapMessage);

    assert.strictEqual(
      dapMessage.body.output,
      'Secret key: sk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890\n'
    );
  });
});

