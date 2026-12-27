#!/usr/bin/env node

/**
 * TraceCloak CI Headless Scanner
 * Grounded in CWE-798 & CWE-532.
 * - Confirmed pattern match: fails build (exit code 1)
 * - Entropy-only matches: annotates GitHub Action without failing build
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { scanTextForSecrets } from '../packages/core-ts/dist/index.js';

function scanDirectory(dir, fileList = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (
        entry.name === 'node_modules' ||
        entry.name === '.git' ||
        entry.name === 'dist' ||
        entry.name === 'out' ||
        entry.name === 'build' ||
        entry.name === '.dart_tool' ||
        entry.name === 'rules' || // rule definitions themselves hold example tokens
        entry.name === 'examples' ||
        entry.name === 'marketing' // promo video and blog show fake demo keys on purpose
      ) {
        continue;
      }
      scanDirectory(fullPath, fileList);
    } else if (entry.isFile()) {
      // Skip lockfiles, markdown documentation, rule definitions, and test fixtures in self-test mode
      if (
        entry.name.endsWith('.lock') ||
        entry.name.endsWith('.lockb') ||
        entry.name === 'pnpm-lock.yaml' ||
        entry.name.endsWith('.md') ||
        entry.name.includes('.test.') ||
        entry.name === 'test-vectors.json' ||
        entry.name.endsWith('_test.dart') ||
        entry.name === 'rules.ts' ||
        entry.name === 'rules.dart' ||
        entry.name.includes('demo') ||
        entry.name.includes('example')
      ) {
        continue;
      }
      fileList.push(fullPath);
    }
  }

  return fileList;
}

function runCiScan() {
  const rootDir = process.cwd();
  console.log(`[TraceCloak CI] Scanning repository at: ${rootDir}`);

  const files = scanDirectory(rootDir);
  let confirmedCount = 0;
  let entropyCount = 0;

  for (const filePath of files) {
    const relPath = path.relative(rootDir, filePath).replace(/\\/g, '/');
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      const diags = scanTextForSecrets(content, relPath);

      for (const d of diags) {
        const line = d.line + 1;
        const col = d.character + 1;

        if (d.confidence === 'confirmed') {
          confirmedCount++;
          // GitHub Actions Error Annotation
          console.error(
            `::error file=${relPath},line=${line},col=${col}::[TraceCloak ${d.cwe}] ${d.ruleName}: ${d.preview}`
          );
        } else {
          entropyCount++;
          // GitHub Actions Warning Annotation (does not fail build)
          console.warn(
            `::warning file=${relPath},line=${line},col=${col}::[TraceCloak ${d.cwe}] ${d.ruleName} (Entropy): ${d.preview}`
          );
        }
      }
    } catch {
      // Ignore binary or unreadable files
    }
  }

  console.log('\n--- TraceCloak CI Scan Summary ---');
  console.log(`Files Scanned:              ${files.length}`);
  console.log(`Confirmed Leaks (Errors):   ${confirmedCount}`);
  console.log(`Entropy Flags (Warnings):   ${entropyCount}`);

  if (confirmedCount > 0) {
    console.error(`\n[TraceCloak CI] FAILED: ${confirmedCount} confirmed hardcoded credential(s) detected.`);
    process.exit(1);
  }

  console.log('\n[TraceCloak CI] PASSED: No confirmed credentials found.');
  process.exit(0);
}

runCiScan();
