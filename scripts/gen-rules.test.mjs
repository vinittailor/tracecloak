import { test } from 'node:test';
import assert from 'node:assert';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findStale, render, writeAll } from './gen-rules.mjs';

const TS = 'packages/core-ts/src/rules.generated.ts';
const DART = 'packages/flutter-sdk/lib/src/rules.generated.dart';
const KOTLIN = 'packages/jetbrains-plugin/src/main/kotlin/com/tracecloak/jetbrains/RulesGenerated.kt';
const DART_VECTORS = 'packages/flutter-sdk/test/fixtures/test-vectors.json';
const KOTLIN_VECTORS = 'packages/jetbrains-plugin/src/test/resources/test-vectors.json';

const sample = {
  rules: [
    {
      id: 'plain', name: 'Plain', description: 'd', category: 'auth', severity: 'high', confidence: 'confirmed',
      cwe: 'CWE-798', regex: '\\b(base_[0-9]+)(?:END|$)', prefix: 'base_', dialects: { dart: 'dart_only' },
    },
    {
      id: 'loose', name: 'Loose', description: 'd', category: 'generic', severity: 'medium', confidence: 'heuristic',
      cwe: 'CWE-532', regex: 'key=["\']([a-z]+)', flags: 'i', logOnly: true,
    },
  ],
};

function inTempRoot(run) {
  const root = mkdtempSync(join(tmpdir(), 'tracecloak-gen-'));
  try {
    writeAll(root, render(sample, '[]\n'));
    run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('render produces all five outputs', () => {
  assert.deepStrictEqual(Object.keys(render(sample, '[]\n')).sort(), [TS, DART, KOTLIN, DART_VECTORS, KOTLIN_VECTORS].sort());
});

test('ts output keeps flags, logOnly and prefix', () => {
  const ts = render(sample, '[]\n')[TS];
  assert.match(ts, /flags: "i"/);
  assert.match(ts, /logOnly: true/);
  assert.match(ts, /prefix: "base_"/);
});

test('dart output uses the dialect override and escapes $', () => {
  const out = render(sample, '[]\n');
  assert.match(out[DART], /dart_only/);
  assert.doesNotMatch(out[DART], /base_\[0-9\]/);
  assert.ok(out[KOTLIN].includes(String.raw`(?:END|\$)`), 'an unescaped $ would interpolate in Kotlin');
});

test('kotlin output maps flags, confidence and logOnly', () => {
  const kt = render(sample, '[]\n')[KOTLIN];
  assert.match(kt, /RegexOption\.IGNORE_CASE/);
  assert.match(kt, /Confidence\.HEURISTIC/);
  assert.match(kt, /logOnly = true/);
});

test('check ignores CRLF', () => inTempRoot((root) => {
  const file = join(root, TS);
  writeFileSync(file, readFileSync(file, 'utf8').replace(/\n/g, '\r\n'));
  assert.deepStrictEqual(findStale(root, render(sample, '[]\n')), []);
}));

test('check names a file that was edited or is missing', () => inTempRoot((root) => {
  writeFileSync(join(root, KOTLIN), readFileSync(join(root, KOTLIN), 'utf8').replace('plain', 'plane'));
  rmSync(join(root, DART));
  assert.deepStrictEqual(findStale(root, render(sample, '[]\n')).sort(), [DART, KOTLIN].sort());
}));
