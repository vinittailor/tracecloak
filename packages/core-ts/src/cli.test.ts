import { test, describe } from 'node:test';
import assert from 'node:assert';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { execFileSync } from 'node:child_process';
import { RedactionEngine } from './engine.js';
import { createLineRedactor, loadLocalEnvSecrets, parseRunArgs } from './cli.js';

describe('TraceCloak CLI Wrapper Tests', () => {
  test('parseRunArgs parses mode, keys, and command after --', () => {
    const parsed = parseRunArgs([
      'run',
      '--mode=full',
      '--keys=xyz_key,mpin',
      '--',
      'node',
      'demo.js',
      '--flag',
    ]);
    assert.strictEqual(parsed.mode, 'full');
    assert.deepStrictEqual(parsed.sensitiveKeys, ['xyz_key', 'mpin']);
    assert.strictEqual(parsed.command, 'node');
    assert.deepStrictEqual(parsed.args, ['demo.js', '--flag']);
    assert.strictEqual(parsed.error, undefined);
  });

  test('parseRunArgs returns error on missing command or unknown flag', () => {
    assert.ok(parseRunArgs(['run']).error);
    assert.ok(parseRunArgs(['unknown']).error);
    assert.ok(parseRunArgs(['run', '--badflag', 'node']).error);
  });

  test('createLineRedactor masks secrets split across multiple stdout chunks', () => {
    const engine = new RedactionEngine();
    const out: string[] = [];
    const redactor = createLineRedactor(engine, (chunk) => out.push(chunk));

    redactor.push('Stripe: sk_live_51Hc29');
    assert.strictEqual(out.length, 0); // Buffered until newline
    redactor.push('KJ8f3ks9fQ2ABCDEF1234567890\n');
    redactor.push('Tail pass=myPass99');
    redactor.flush();

    const joined = out.join('');
    assert.ok(joined.includes('sk_live_****7890'));
    assert.strictEqual(joined.includes('51Hc29KJ8f3ks9fQ2'), false);
    assert.strictEqual(joined.includes('myPass99'), false);
  });

  test('loadLocalEnvSecrets reads .env and local.properties values', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tc-cli-env-'));
    try {
      fs.writeFileSync(path.join(dir, '.env'), 'API_KEY="myEnvSecret123"\nSHORT=abc\n');
      fs.writeFileSync(path.join(dir, 'local.properties'), 'sdk.key=localPropSecret99\n');
      const secrets = loadLocalEnvSecrets(dir);
      assert.ok(secrets.includes('myEnvSecret123'));
      assert.ok(secrets.includes('localPropSecret99'));
      assert.strictEqual(secrets.includes('abc'), false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test('CLI masks stdout end-to-end when wrapping node test-workspace/demo.js', () => {
    const cliPath = path.resolve(__dirname, '..', 'dist', 'cli.js');
    const demoPath = path.resolve(__dirname, '..', '..', '..', 'test-workspace', 'demo.js');
    const output = execFileSync(
      process.execPath,
      [cliPath, 'run', '--keys=xyz_key', '--', process.execPath, demoPath],
      { encoding: 'utf-8' }
    );

    assert.ok(output.includes('sk_live_****7890'));
    assert.strictEqual(output.includes('51Hc29KJ8f3ks9fQ2'), false);
    assert.strictEqual(output.includes('mySecretPass99'), false);
    assert.strictEqual(output.includes('482910'), false);
    assert.strictEqual(output.includes('keyss here'), false);
  });
});
