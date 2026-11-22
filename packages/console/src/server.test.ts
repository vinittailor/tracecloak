import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import * as http from 'node:http';
import { ConsoleServer } from './server.js';

describe('Local Console & MCP API Server Tests', () => {
  let server: ConsoleServer;
  let serverInfo: { port: number; host: string; token: string; url: string };

  before(async () => {
    server = new ConsoleServer({
      token: 'test-session-secret-token-12345678',
      port: 0,
    });
    serverInfo = await server.start();

    // Populate mock redacted events
    server.getBuffer().add({
      ruleId: 'stripe-secret-key',
      ruleName: 'Stripe Live Secret Key',
      category: 'payment',
      severity: 'high',
      confidence: 'confirmed',
      cwe: 'CWE-798',
      preview: 'sk_live_****9fQ2',
      maskedLength: 24,
      source: 'debug-console',
    });

    server.getBuffer().add({
      ruleId: 'aws-access-key-id',
      ruleName: 'AWS Access Key ID',
      category: 'cloud',
      severity: 'high',
      confidence: 'confirmed',
      cwe: 'CWE-798',
      preview: 'AKIA****MPLE',
      maskedLength: 20,
      source: 'static-audit',
    });
  });

  after(async () => {
    await server.stop();
  });

  function makeRequest(
    path: string,
    options: {
      method?: string;
      token?: string;
      headers?: Record<string, string>;
      body?: any;
    } = {}
  ): Promise<{ statusCode: number; headers: http.IncomingHttpHeaders; data: any }> {
    return new Promise((resolve, reject) => {
      const headers: Record<string, string> = { ...options.headers };
      if (options.token) {
        headers['Authorization'] = `Bearer ${options.token}`;
      }
      if (options.body) {
        headers['Content-Type'] = 'application/json';
      }

      const req = http.request(
        {
          hostname: serverInfo.host,
          port: serverInfo.port,
          path,
          method: options.method ?? 'GET',
          headers,
        },
        (res) => {
          let raw = '';
          res.on('data', (c) => (raw += c.toString('utf-8')));
          res.on('end', () => {
            let data = raw;
            try {
              data = JSON.parse(raw);
            } catch {}
            resolve({ statusCode: res.statusCode || 500, headers: res.headers, data });
          });
        }
      );

      req.on('error', (err) => reject(err));
      if (options.body) {
        req.write(JSON.stringify(options.body));
      }
      req.end();
    });
  }

  describe('Security Boundaries (Threat Model Checklist)', () => {
    test('strictly binds to 127.0.0.1 (never 0.0.0.0)', () => {
      assert.strictEqual(serverInfo.host, '127.0.0.1');
      assert.throws(() => {
        new ConsoleServer({ host: '0.0.0.0' as any });
      }, /Security violation/);
    });

    test('rejects requests with no authentication token with HTTP 401', async () => {
      const res = await makeRequest('/api/logs');
      assert.strictEqual(res.statusCode, 401);
      assert.strictEqual(res.data.error, 'Unauthorized');
    });

    test('rejects requests with an invalid authentication token with HTTP 401', async () => {
      const res = await makeRequest('/api/logs', { token: 'bogus-token-xyz' });
      assert.strictEqual(res.statusCode, 401);
    });

    test('allows requests with valid token in Authorization Bearer header', async () => {
      const res = await makeRequest('/api/logs', { token: serverInfo.token });
      assert.strictEqual(res.statusCode, 200);
      assert.ok(Array.isArray(res.data.logs));
      assert.strictEqual(res.data.logs.length, 2);
    });

    test('allows requests with valid token in query param', async () => {
      const res = await makeRequest(`/api/stats?token=${serverInfo.token}`);
      assert.strictEqual(res.statusCode, 200);
      assert.strictEqual(res.data.total, 2);
      assert.strictEqual(res.data.byCategory.payment, 1);
      assert.strictEqual(res.data.byCategory.cloud, 1);
    });
  });

  describe('Local Dashboard Route', () => {
    test('renders dashboard HTML when authenticated', async () => {
      const res = await makeRequest(`/?token=${serverInfo.token}`);
      assert.strictEqual(res.statusCode, 200);
      assert.ok(res.data.includes('TraceCloak Local Console'));
      assert.ok(res.data.includes('127.0.0.1'));
    });
  });

  describe('Model Context Protocol (MCP) JSON-RPC 2.0 Endpoint', () => {
    test('handles MCP initialize', async () => {
      const res = await makeRequest('/mcp', {
        method: 'POST',
        token: serverInfo.token,
        body: {
          jsonrpc: '2.0',
          id: 1,
          method: 'initialize',
        },
      });

      assert.strictEqual(res.statusCode, 200);
      assert.strictEqual(res.data.result.serverInfo.name, 'tracecloak-local-console');
    });

    test('handles MCP tools/list', async () => {
      const res = await makeRequest('/mcp', {
        method: 'POST',
        token: serverInfo.token,
        body: {
          jsonrpc: '2.0',
          id: 2,
          method: 'tools/list',
        },
      });

      assert.strictEqual(res.statusCode, 200);
      const toolNames = res.data.result.tools.map((t: any) => t.name);
      assert.ok(toolNames.includes('get_redacted_logs'));
      assert.ok(toolNames.includes('search_logs'));
      assert.ok(toolNames.includes('get_audit_summary'));
    });

    test('handles MCP tools/call for get_redacted_logs with zero raw secrets', async () => {
      const res = await makeRequest('/mcp', {
        method: 'POST',
        token: serverInfo.token,
        body: {
          jsonrpc: '2.0',
          id: 3,
          method: 'tools/call',
          params: {
            name: 'get_redacted_logs',
            arguments: { category: 'payment' },
          },
        },
      });

      assert.strictEqual(res.statusCode, 200);
      const textContent = res.data.result.content[0].text;
      const logs = JSON.parse(textContent);
      assert.strictEqual(logs.length, 1);
      assert.strictEqual(logs[0].ruleId, 'stripe-secret-key');
      assert.strictEqual(logs[0].preview, 'sk_live_****9fQ2');
      // Zero custody check
      assert.strictEqual(logs[0].raw, undefined);
    });

    test('handles MCP resources/list and resources/read', async () => {
      const listRes = await makeRequest('/mcp', {
        method: 'POST',
        token: serverInfo.token,
        body: { jsonrpc: '2.0', id: 4, method: 'resources/list' },
      });
      assert.strictEqual(listRes.data.result.resources[0].uri, 'tracecloak://logs/recent');

      const readRes = await makeRequest('/mcp', {
        method: 'POST',
        token: serverInfo.token,
        body: {
          jsonrpc: '2.0',
          id: 5,
          method: 'resources/read',
          params: { uri: 'tracecloak://logs/recent' },
        },
      });
      assert.strictEqual(readRes.statusCode, 200);
      assert.ok(readRes.data.result.contents[0].text.includes('stripe-secret-key'));
    });
  });
});

