import { ConsoleServer } from '../packages/console/dist/server.js';
import { exec } from 'node:child_process';

const server = new ConsoleServer({ port: 7443 });
const { port, host, token, url } = await server.start();

// Seed buffer with sample audit events so the dashboard has rich preview data
const buffer = server.getBuffer();
buffer.add({
  ruleId: 'stripe-secret-key',
  ruleName: 'Stripe Live Secret Key',
  category: 'payment',
  severity: 'error',
  confidence: 'confirmed',
  preview: 'sk_live_****9fQ2',
  maskedLength: 32,
  source: 'vscode-dap',
  cwe: 'CWE-798',
});

buffer.add({
  ruleId: 'github-pat',
  ruleName: 'GitHub Personal Access Token',
  category: 'vcs',
  severity: 'error',
  confidence: 'confirmed',
  preview: 'ghp_****uvwx',
  maskedLength: 40,
  source: 'vscode-dap',
  cwe: 'CWE-798',
});

buffer.add({
  ruleId: 'database-connection-url',
  ruleName: 'Database Connection URL',
  category: 'database',
  severity: 'error',
  confidence: 'confirmed',
  preview: 'postgres://admin:****@db.internal:5432/production', // tracecloak-ignore
  maskedLength: 45,
  source: 'node-sdk',
  cwe: 'CWE-532',
});

buffer.add({
  ruleId: 'high-entropy-secret',
  ruleName: 'Potential High-Entropy Hardcoded Secret',
  category: 'general',
  severity: 'warning',
  confidence: 'entropy',
  preview: 'a8f4****21c9',
  maskedLength: 24,
  source: 'git-pre-commit',
  cwe: 'CWE-798',
});

console.log('===========================================================');
console.log('   🛡️  TRACECLOAK LOCAL CONSOLE & MCP DASHBOARD  🛡️');
console.log('===========================================================');
console.log(`\nURL:     ${url}`);
console.log(`Host:    ${host} (Strictly 127.0.0.1 - Zero external exposure)`);
console.log(`Token:   ${token}`);
console.log('\nFeatures:');
console.log('  • Real-time stats & secret event stream');
console.log('  • Category & severity filtering');
console.log('  • Model Context Protocol (MCP) endpoint at POST /mcp');
console.log('  • Zero Custody: Zero raw secrets stored on disk or memory');
console.log('\nPress Ctrl+C to stop the console server.');

// Attempt to open default browser automatically
const startCmd = process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
exec(startCmd, () => {});
