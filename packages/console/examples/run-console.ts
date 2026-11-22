import { ConsoleServer } from '../src/index.js';

async function main() {
  const consoleServer = new ConsoleServer({
    port: 4242,
  });

  const { url, token, port, host } = await consoleServer.start();
  console.log(`TraceCloak Console running at http://${host}:${port}`);
  console.log(`Access Token: ${token}`);
  console.log(`Direct Dashboard URL: ${url}`);
  console.log(`MCP Endpoint: http://${host}:${port}/mcp`);

  // Ingest sample redacted event (Zero custody: masked preview only)
  consoleServer.getBuffer().add({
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

  console.log('Sample event buffered. Press Ctrl+C to stop.');
}

main().catch(console.error);

