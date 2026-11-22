import * as vscode from 'vscode';
import { scanGitHistory, GitFinding } from '@tracecloak/core';

export async function runGitHistoryScan(outputChannel: vscode.OutputChannel): Promise<void> {
  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (!workspaceFolders || workspaceFolders.length === 0) {
    vscode.window.showErrorMessage('TraceCloak: No open workspace to scan Git history.');
    return;
  }

  const workspaceRoot = workspaceFolders[0].uri.fsPath;

  await vscode.window.withProgress(
    {
      location: vscode.ProgressLocation.Notification,
      title: 'TraceCloak: Scanning Git commit history for leaked secrets...',
      cancellable: false,
    },
    async (progress) => {
      progress.report({ increment: 10, message: 'Running git log inspection...' });

      try {
        const findings = await scanGitHistory(workspaceRoot);

        outputChannel.clear();
        outputChannel.appendLine('================================================================');
        outputChannel.appendLine('           TraceCloak — Git History Audit Report                ');
        outputChannel.appendLine('================================================================');
        outputChannel.appendLine(`Repository: ${workspaceRoot}`);
        outputChannel.appendLine(`Audit Date: ${new Date().toISOString()}`);
        outputChannel.appendLine(`Total Leaked Secret Findings: ${findings.length}`);
        outputChannel.appendLine('----------------------------------------------------------------\n');

        if (findings.length === 0) {
          outputChannel.appendLine('No hardcoded secrets detected in Git commit history. Clean repository!\n');
          vscode.window.showInformationMessage('TraceCloak: Git history scan complete. 0 secrets found!');
        } else {
          for (let i = 0; i < findings.length; i++) {
            const f = findings[i];
            outputChannel.appendLine(`Finding #${i + 1}:`);
            outputChannel.appendLine(`  Commit:     ${f.commitHash}`);
            outputChannel.appendLine(`  Author:     ${f.author}`);
            outputChannel.appendLine(`  Date:       ${f.date}`);
            outputChannel.appendLine(`  File:       ${f.file}:${f.line}`);
            outputChannel.appendLine(`  Rule:       ${f.ruleName} [${f.cwe}] (${f.confidence})`);
            outputChannel.appendLine(`  Severity:   ${f.severity.toUpperCase()}`);
            outputChannel.appendLine(`  Preview:    ${f.preview}`); // Masked preview only (Zero custody)
            outputChannel.appendLine('');
          }

          outputChannel.show(true);
          vscode.window.showWarningMessage(
            `TraceCloak: Found ${findings.length} hardcoded secret(s) in Git commit history! Check output report.`
          );
        }
      } catch (err: any) {
        vscode.window.showErrorMessage(`TraceCloak Git scan failed: ${err.message}`);
      }
    }
  );
}

