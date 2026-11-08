import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import { SecureLog } from './secureLog.js';

describe('Node.js SecureLog SDK Unit Tests', () => {
  const originalEnv = process.env.NODE_ENV;
  let loggedOutput: any[] = [];

  beforeEach(() => {
    loggedOutput = [];
    SecureLog.setLogSink((...args) => loggedOutput.push(args));
    SecureLog.setMode('partial');
    delete process.env.NODE_ENV;
  });

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
  });

  describe('SecureLog.mask convenience helper', () => {
    test('masks secret in partial mode', () => {
      const secret = 'sk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890';
      const masked = SecureLog.mask(secret, 'partial');
      assert.ok(masked.startsWith('sk_live_****'));
      assert.ok(masked.endsWith('7890'));
      assert.strictEqual(masked.includes('51Hc29KJ8f3ks9fQ2ABCDEF12'), false);
    });

    test('masks secret in full shape-preserving mode with zero character overlap', () => {
      const secret = 'sk_live_51Hc29KJ8f3ks9fQ2';
      const masked = SecureLog.mask(secret, 'full');
      assert.strictEqual(masked, 'aa_aaaa_00aa00aa0a0aa0aa0');
    });
  });

  describe('SecureLog.print structured logging', () => {
    test('redacts secrets in simple string arguments', () => {
      SecureLog.print('Payment attempted with key:', 'sk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890');

      assert.strictEqual(loggedOutput.length, 1);
      assert.strictEqual(loggedOutput[0][0], 'Payment attempted with key:');
      assert.ok(loggedOutput[0][1].includes('sk_live_****7890'));
      assert.strictEqual(loggedOutput[0][1].includes('51Hc29KJ8f3ks9fQ2ABCDEF12'), false);
    });

    test('recursively redacts secrets in deeply nested objects and arrays', () => {
      const payload = {
        user: 'alice',
        credentials: {
          awsKey: 'AKIAIOSFODNN7EXAMPLE',
          tokens: ['ghp_16C7e42F292c6912E7710c838347Ae178B4a'],
        },
      };

      SecureLog.print('Config:', payload);

      assert.strictEqual(loggedOutput.length, 1);
      const loggedPayload = loggedOutput[0][1];
      assert.strictEqual(loggedPayload.user, 'alice');
      assert.ok(loggedPayload.credentials.awsKey.includes('AKIA****MPLE'));
      assert.strictEqual(loggedPayload.credentials.awsKey.includes('IOSFODNN7EXA'), false);
      assert.ok(loggedPayload.credentials.tokens[0].includes('ghp_****8B4a'));
      assert.strictEqual(loggedPayload.credentials.tokens[0].includes('16C7e42F292c6912E7710c838347Ae17'), false);
    });

    test('redacts secrets inside Error message and stack traces', () => {
      const err = new Error('Database connection failed to postgres://admin:secretPass123@localhost:5432/db');
      SecureLog.print('Caught error:', err);

      assert.strictEqual(loggedOutput.length, 1);
      const loggedErr = loggedOutput[0][1];
      assert.strictEqual(loggedErr.message.includes('secretPass123'), false);
      if (loggedErr.stack) {
        assert.strictEqual(loggedErr.stack.includes('secretPass123'), false);
      }
    });
  });

  describe('Production Gating (Zero Production Footprint)', () => {
    test('completely no-ops when NODE_ENV is production', () => {
      process.env.NODE_ENV = 'production';
      SecureLog.print('This must not be logged:', 'sk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890');

      assert.strictEqual(loggedOutput.length, 0, 'SecureLog.print must not output anything in production');
    });
  });
});

