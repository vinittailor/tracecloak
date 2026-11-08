import { spawn } from 'node:child_process';
import { AuditScanOptions, scanTextForSecrets } from './audit.js';

export interface GitFinding {
  commitHash: string;
  author: string;
  date: string;
  file: string;
  line: number;
  ruleId: string;
  ruleName: string;
  severity: string;
  confidence: string;
  cwe: string;
  preview: string;
}

export interface GitScanOptions extends AuditScanOptions {
  maxCommits?: number;
  since?: string;
  onProgress?: (scannedCommits: number) => void;
}

/**
 * Scans Git repository commit history diffs for hardcoded secrets.
 * Analyzes added lines in previous commits to identify leaked secrets.
 */
export async function scanGitHistory(
  repoRoot: string,
  options: GitScanOptions = {}
): Promise<GitFinding[]> {
  const args = ['log', '-p', '-U0', '--no-color'];

  if (options.maxCommits) {
    args.push(`-n${options.maxCommits}`);
  }
  if (options.since) {
    args.push(`--since=${options.since}`);
  }

  return new Promise((resolve, reject) => {
    const gitProcess = spawn('git', args, { cwd: repoRoot });
    let stdoutData = '';
    let stderrData = '';

    gitProcess.stdout.on('data', (chunk) => {
      stdoutData += chunk.toString('utf-8');
    });

    gitProcess.stderr.on('data', (chunk) => {
      stderrData += chunk.toString('utf-8');
    });

    gitProcess.on('error', (err) => {
      reject(new Error(`Failed to execute git log: ${err.message}`));
    });

    gitProcess.on('close', (code) => {
      if (code !== 0 && stderrData.length > 0) {
        return reject(new Error(`git log failed with code ${code}: ${stderrData}`));
      }

      const findings = parseGitLogDiff(stdoutData, options);
      resolve(findings);
    });
  });
}

/**
 * Parses git log diff output and runs secret detection on added lines.
 */
export function parseGitLogDiff(diffOutput: string, options: AuditScanOptions = {}): GitFinding[] {
  const findings: GitFinding[] = [];
  const lines = diffOutput.split(/\r?\n/);

  let currentCommit = '';
  let currentAuthor = '';
  let currentDate = '';
  let currentFile = '';
  let currentLineNumber = 0;

  for (const line of lines) {
    if (line.startsWith('commit ')) {
      currentCommit = line.slice(7, 15);
      currentFile = '';
    } else if (line.startsWith('Author: ')) {
      currentAuthor = line.slice(8).trim();
    } else if (line.startsWith('Date:   ')) {
      currentDate = line.slice(8).trim();
    } else if (line.startsWith('diff --git ')) {
      const parts = line.split(' ');
      if (parts.length >= 4) {
        currentFile = parts[3].replace(/^b\//, '');
      }
    } else if (line.startsWith('@@ ')) {
      // Chunk header: @@ -old,count +new,count @@
      const match = /\+([0-9]+)/.exec(line);
      if (match) {
        currentLineNumber = parseInt(match[1], 10);
      }
    } else if (line.startsWith('+') && !line.startsWith('+++')) {
      // Added line
      const addedContent = line.slice(1);
      const diagnostics = scanTextForSecrets(addedContent, currentFile, options);

      for (const diag of diagnostics) {
        findings.push({
          commitHash: currentCommit,
          author: currentAuthor,
          date: currentDate,
          file: currentFile,
          line: currentLineNumber,
          ruleId: diag.ruleId,
          ruleName: diag.ruleName,
          severity: diag.severity,
          confidence: diag.confidence,
          cwe: diag.cwe,
          preview: diag.preview,
        });
      }

      currentLineNumber++;
    } else if (!line.startsWith('-')) {
      currentLineNumber++;
    }
  }

  return findings;
}

