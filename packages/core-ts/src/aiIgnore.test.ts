import { test, describe } from 'node:test';
import assert from 'node:assert';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  updateIgnoreContent,
  mergeClaudeSettingsContent,
  syncAiIgnoreFiles,
  DEFAULT_SECRET_PATTERNS,
} from './aiIgnore.js';

describe('AI Ignore File Auto-Management Unit Tests', () => {
  test('creates new managed block when file is initially empty', () => {
    const updated = updateIgnoreContent('', DEFAULT_SECRET_PATTERNS);

    assert.ok(updated.includes('# --- TraceCloak Managed AI-Ignore Rules (Auto-Generated) ---'));
    assert.ok(updated.includes('.env'));
    assert.ok(updated.includes('local.properties'));
    assert.ok(updated.includes('*.pem'));
    assert.ok(updated.includes('# --- End TraceCloak Managed AI-Ignore Rules ---'));
  });

  test('preserves user custom rules and comments outside managed block', () => {
    const existing = `
# User custom ignore rules
dist/
build/
coverage/
    `;

    const updated = updateIgnoreContent(existing, DEFAULT_SECRET_PATTERNS);

    assert.ok(updated.includes('# User custom ignore rules'));
    assert.ok(updated.includes('dist/'));
    assert.ok(updated.includes('build/'));
    assert.ok(updated.includes('coverage/'));
    assert.ok(updated.includes('.env'));
  });

  test('does not duplicate patterns already present in user rules', () => {
    const existing = `
.env
my-custom-file.txt
    `;

    const updated = updateIgnoreContent(existing, ['.env', '.env.*', 'local.properties']);

    // .env is already in user rules, so managed block shouldn't re-add it
    const matches = updated.match(/^\.env$/gm);
    assert.strictEqual(matches?.length, 1, '.env should appear exactly once in the file');
    assert.ok(updated.includes('local.properties'));
  });

  test('replaces old managed block cleanly on multiple sync passes without duplicate headers', () => {
    const pass1 = updateIgnoreContent('', ['.env', 'local.properties']);
    const pass2 = updateIgnoreContent(pass1, ['.env', 'local.properties', '*.pem']);

    const headerMatches = pass2.match(/# --- TraceCloak Managed AI-Ignore Rules/g);
    assert.strictEqual(headerMatches?.length, 1, 'Header must not be duplicated');
    assert.ok(pass2.includes('*.pem'));
  });

  test('mergeClaudeSettingsContent merges Read/Edit/Write deny rules without Bash blocking', () => {
    const existing = JSON.stringify({
      permissions: {
        allow: ['Read(src/**)'],
        deny: ['Read(.env)'],
      },
    });
    const next = mergeClaudeSettingsContent(existing);
    assert.ok(next !== null);
    const parsed = JSON.parse(next!);
    assert.deepStrictEqual(parsed.permissions.allow, ['Read(src/**)']);
    assert.ok(parsed.permissions.deny.includes('Read(.env)'));
    assert.ok(parsed.permissions.deny.includes('Read(**/key.properties)'));
    assert.ok(!parsed.permissions.deny.some((r: string) => r.startsWith('Bash(')));
    // Idempotent second pass
    assert.strictEqual(mergeClaudeSettingsContent(next), null);
  });

  test('syncAiIgnoreFiles creates .aiignore, .codeiumignore, and .claude/settings.json', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tc-aiignore-'));
    try {
      const res = await syncAiIgnoreFiles(tmpDir);
      assert.ok(res.updatedTargets.includes('.aiignore'));
      assert.ok(res.updatedTargets.includes('.codeiumignore'));
      assert.ok(res.updatedTargets.includes('.cursorignore'));
      assert.ok(res.updatedTargets.includes('.claude/settings.json'));
      assert.ok(fs.existsSync(path.join(tmpDir, '.claude', 'settings.json')));
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

