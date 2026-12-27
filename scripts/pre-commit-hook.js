#!/usr/bin/env node

/**
 * TraceCloak Pre-Commit Hook
 * Intercepts staged git changes and blocks commits containing confirmed credentials (CWE-798).
 */

import { execSync } from 'node:child_process';
import { scanTextForSecrets } from '../packages/core-ts/dist/index.js';

function runPreCommit() {
  console.log('[TraceCloak] Scanning staged files for credentials...');

  let diffOutput = '';
  try {
    diffOutput = execSync('git diff --cached -U0 --no-color', { encoding: 'utf-8' });
  } catch (err) {
    // Not a git repository or no git available
    return;
  }

  if (!diffOutput.trim()) {
    console.log('[TraceCloak] No staged changes detected.');
    return;
  }

  const lines = diffOutput.split(/\r?\n/);
  let currentFile = '';
  let currentLine = 0;

  const confirmedIssues = [];
  const entropyIssues = [];

  for (const line of lines) {
    if (line.startsWith('diff --git ')) {
      const parts = line.split(' ');
      if (parts.length >= 4) {
        currentFile = parts[3].replace(/^b\//, '');
      }
    } else if (line.startsWith('@@ ')) {
      const m = /\+([0-9]+)/.exec(line);
      if (m) currentLine = parseInt(m[1], 10);
    } else if (line.startsWith('+') && !line.startsWith('+++')) {
      // Skip test fixtures, rule definitions, documentation, and lockfiles
      if (
        currentFile.includes('.test.') ||
        currentFile.endsWith('_test.dart') ||
        currentFile.startsWith('rules/') ||
        currentFile.endsWith('/test-vectors.json') ||
        currentFile.endsWith('.md') ||
        currentFile.endsWith('.lock') ||
        currentFile === 'pnpm-lock.yaml' ||
        currentFile.endsWith('rules.ts') ||
        currentFile.endsWith('rules.dart') ||
        currentFile.includes('demo') ||
        currentFile.includes('examples/') ||
        currentFile.startsWith('marketing/')
      ) {
        currentLine++;
        continue;
      }

      const addedContent = line.slice(1);
      const diags = scanTextForSecrets(addedContent, currentFile);

      for (const d of diags) {
        const issue = {
          file: currentFile,
          line: currentLine,
          rule: d.ruleName,
          cwe: d.cwe,
          confidence: d.confidence,
          preview: d.preview,
        };

        if (d.confidence === 'confirmed') {
          confirmedIssues.push(issue);
        } else {
          entropyIssues.push(issue);
        }
      }
      currentLine++;
    }
  }

  if (entropyIssues.length > 0) {
    console.warn('\n[TraceCloak] Warning: Potential high-entropy secrets detected:');
    for (const issue of entropyIssues) {
      console.warn(`  - ${issue.file}:${issue.line} [${issue.cwe}] ${issue.rule} (${issue.preview})`);
    }
  }

  if (confirmedIssues.length > 0) {
    console.error('\n================================================================');
    console.error('      TraceCloak Pre-Commit Blocked: Leaked Credentials Found   ');
    console.error('================================================================');
    for (const issue of confirmedIssues) {
      console.error(`  ERROR: ${issue.file}:${issue.line} - ${issue.rule} [${issue.cwe}]`);
      console.error(`         Masked Preview: ${issue.preview}`);
    }
    console.error('\nPlease move credentials to a gitignored .env file or add // tracecloak-ignore if intentional.');
    console.error('Commit aborted to protect repository security.\n');
    process.exit(1);
  }

  console.log('[TraceCloak] All staged files clean. Commit approved.');
}

runPreCommit();

