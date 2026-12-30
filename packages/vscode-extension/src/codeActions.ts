import * as vscode from 'vscode';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { RedactionEngine } from '@tracecloak/core';
import { diagnosticMetadataMap, TraceCloakDiagnosticsManager } from './diagnostics.js';

export class TraceCloakCodeActionProvider implements vscode.CodeActionProvider {
  public static readonly providedCodeActionKinds = [vscode.CodeActionKind.QuickFix];

  public provideCodeActions(
    document: vscode.TextDocument,
    range: vscode.Range | vscode.Selection,
    context: vscode.CodeActionContext
  ): vscode.CodeAction[] {
    const actions: vscode.CodeAction[] = [];

    for (const diagnostic of context.diagnostics) {
      if (diagnostic.source !== 'TraceCloak') continue;

      const meta = diagnosticMetadataMap.get(diagnostic);
      if (!meta) continue;

      // Quick-Fix 1: Extract to .env
      const extractAction = new vscode.CodeAction(
        `TraceCloak: Extract to .env as ${meta.suggestedEnvKey}`,
        vscode.CodeActionKind.QuickFix
      );
      extractAction.diagnostics = [diagnostic];
      extractAction.isPreferred = true;
      extractAction.command = {
        command: 'tracecloak.executeExtractToEnv',
        title: 'Extract to .env',
        arguments: [document, diagnostic.range, meta],
      };
      actions.push(extractAction);

      // Quick-Fix 2: Mark as not a secret (False Positive)
      const allowlistAction = new vscode.CodeAction(
        `TraceCloak: Mark as not a secret (Allowlist false positive)`,
        vscode.CodeActionKind.QuickFix
      );
      allowlistAction.diagnostics = [diagnostic];
      allowlistAction.command = {
        command: 'tracecloak.ignoreFalsePositive',
        title: 'Allowlist false positive',
        arguments: [document, meta.raw],
      };
      actions.push(allowlistAction);

      // Quick-Fix 3: Turn off file checking altogether
      const turnOffAction = new vscode.CodeAction(
        'TraceCloak: Turn off file checking',
        vscode.CodeActionKind.QuickFix
      );
      turnOffAction.diagnostics = [diagnostic];
      turnOffAction.command = {
        command: 'tracecloak.turnOffFileCheck',
        title: 'Turn Off File Checking',
      };
      actions.push(turnOffAction);
    }

    return actions;
  }
}

/**
 * Executes the quick-fix chain in one action:
 * 1. Replace hardcoded secret in source with language-appropriate env access (Dart: Platform.environment, JS/TS: process.env)
 * 2. Append key=value to .env in workspace root
 * 3. Auto-add .env to .gitignore if not already covered
 * 4. Auto-register secret value with engine for instant debug console redaction
 */
export async function executeExtractToEnv(
  document: vscode.TextDocument,
  range: vscode.Range,
  meta: any,
  engine: RedactionEngine,
  diagnosticsManager: TraceCloakDiagnosticsManager
): Promise<void> {
  const workspaceFolder = vscode.workspace.getWorkspaceFolder(document.uri);
  if (!workspaceFolder) {
    vscode.window.showErrorMessage('TraceCloak: Cannot extract to .env outside of a workspace.');
    return;
  }

  const workspaceRoot = workspaceFolder.uri.fsPath;
  const fileName = document.fileName.toLowerCase();

  // Determine language-specific replacement
  let replacementExpr = `process.env.${meta.suggestedEnvKey}`;
  if (fileName.endsWith('.dart')) {
    replacementExpr = `Platform.environment['${meta.suggestedEnvKey}']`;
  }

  // 1. Replace string in document
  const edit = new vscode.WorkspaceEdit();

  // If the secret is inside quotes, replace quotes as well if needed
  const lineText = document.lineAt(range.start.line).text;
  const startChar = range.start.character;
  const endChar = range.end.character;

  let replaceRange = range;
  // If wrapped in single or double quotes, replace surrounding quotes
  if (startChar > 0 && endChar < lineText.length) {
    const prevChar = lineText[startChar - 1];
    const nextChar = lineText[endChar];
    if ((prevChar === '"' && nextChar === '"') || (prevChar === "'" && nextChar === "'")) {
      replaceRange = new vscode.Range(
        new vscode.Position(range.start.line, startChar - 1),
        new vscode.Position(range.end.line, endChar + 1)
      );
    }
  }

  edit.replace(document.uri, replaceRange, replacementExpr);
  await vscode.workspace.applyEdit(edit);
  await document.save();

  // 2. Append to .env
  const envPath = path.join(workspaceRoot, '.env');
  const envEntry = `${meta.suggestedEnvKey}="${meta.raw}"\n`;

  try {
    await fs.promises.appendFile(envPath, envEntry, 'utf-8');
  } catch (err: any) {
    vscode.window.showErrorMessage(`Failed to write to .env: ${err.message}`);
    return;
  }

  // 3. Auto-add .env to .gitignore if not already covered
  const gitignorePath = path.join(workspaceRoot, '.gitignore');
  try {
    let gitignoreContent = '';
    if (fs.existsSync(gitignorePath)) {
      gitignoreContent = await fs.promises.readFile(gitignorePath, 'utf-8');
    }

    const hasEnvEntry = /^\s*\.env(?:\s|$)/m.test(gitignoreContent);
    if (!hasEnvEntry) {
      const addition = gitignoreContent.endsWith('\n') || gitignoreContent.length === 0 ? '.env\n' : '\n.env\n';
      await fs.promises.appendFile(gitignorePath, addition, 'utf-8');
    }
  } catch {
    // Non-fatal if gitignore update fails
  }

  // 4. Auto-register key with engine immediately
  engine.addExactMatches([meta.raw]);

  // 5. Refresh diagnostics
  diagnosticsManager.updateDiagnostics(document);

  vscode.window.showInformationMessage(
    `TraceCloak: Extracted to .env as ${meta.suggestedEnvKey}. Secret is now protected in the console and .env is gitignored.`
  );
}

export async function ignoreFalsePositive(
  document: vscode.TextDocument,
  secretRaw: string,
  diagnosticsManager: TraceCloakDiagnosticsManager
): Promise<void> {
  const config = vscode.workspace.getConfiguration('tracecloak');
  const currentAllowlist = config.get<string[]>('allowlist', []);

  if (!currentAllowlist.includes(secretRaw)) {
    const updated = [...currentAllowlist, secretRaw];
    await config.update('allowlist', updated, vscode.ConfigurationTarget.Workspace);
  }

  diagnosticsManager.updateDiagnostics(document, [...currentAllowlist, secretRaw]);
  vscode.window.showInformationMessage('TraceCloak: Marked as not a secret. Added to workspace allowlist.');
}

