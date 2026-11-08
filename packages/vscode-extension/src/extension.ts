import * as vscode from 'vscode';
import { RedactionEngine, MaskMode, scanTextForSecrets, syncAiIgnoreFiles } from '@vibeshield/core';
import { ConsoleServer } from '@vibeshield/console';
import { VibeShieldDebugTrackerFactory } from './tracker.js';
import { VibeShieldStatusBar } from './statusBar.js';
import { scanWorkspaceEnvFiles } from './envScanner.js';
import { VibeShieldDiagnosticsManager } from './diagnostics.js';
import { VibeShieldAuditTreeProvider } from './treeView.js';
import {
  VibeShieldCodeActionProvider,
  executeExtractToEnv,
  ignoreFalsePositive,
} from './codeActions.js';
import { runGitHistoryScan } from './gitAudit.js';
import { ScreenShareMonitor } from './screenShareDetector.js';

let engine: RedactionEngine;
let statusBar: VibeShieldStatusBar;
let diagnosticsManager: VibeShieldDiagnosticsManager;
let outputChannel: vscode.OutputChannel;
let consoleServer: ConsoleServer | null = null;
let screenShareMonitor: ScreenShareMonitor | null = null;
let sessionRedactedCount = 0;

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  const config = vscode.workspace.getConfiguration('vibeshield');
  const initialMode = config.get<MaskMode>('mode', 'partial');
  const initialExactSecrets = config.get<string[]>('exactSecrets', []);
  const initialAllowlist = config.get<string[]>('allowlist', []);

  outputChannel = vscode.window.createOutputChannel('VibeShield Audit Report');
  context.subscriptions.push(outputChannel);

  // 1. Initialize core redaction engine
  engine = new RedactionEngine({
    defaultMode: initialMode,
    exactMatches: initialExactSecrets,
    onRedact: (event) => {
      sessionRedactedCount++;
      statusBar.update(engine.getMode(), sessionRedactedCount);
      if (consoleServer) {
        consoleServer.getBuffer().add({
          ruleId: event.ruleId,
          ruleName: event.ruleName,
          category: event.category,
          severity: event.severity,
          confidence: event.confidence,
          cwe: event.cwe,
          preview: event.preview,
          maskedLength: event.maskedLength,
          source: 'debug-console',
        });
      }
    },
  });

  // 2. Initialize and display status bar item
  statusBar = new VibeShieldStatusBar();
  statusBar.update(engine.getMode(), sessionRedactedCount);
  context.subscriptions.push(statusBar);

  // 3. Register DAP tracker factory for all debug sessions
  const trackerFactory = new VibeShieldDebugTrackerFactory(engine);
  context.subscriptions.push(
    vscode.debug.registerDebugAdapterTrackerFactory('*', trackerFactory)
  );

  // 4. Initialize Diagnostics Manager and Tree Provider for Exposed Secrets Tab
  const treeProvider = new VibeShieldAuditTreeProvider();
  context.subscriptions.push(
    vscode.window.registerTreeDataProvider('vibeshield.exposedSecretsView', treeProvider)
  );

  diagnosticsManager = new VibeShieldDiagnosticsManager((uri, rawDiags) => {
    treeProvider.updateFileFindings(uri, rawDiags);
  });
  context.subscriptions.push(diagnosticsManager);

  // Audit open text documents in real time
  const runDocAudit = (doc: vscode.TextDocument) => {
    const allowlist = vscode.workspace.getConfiguration('vibeshield').get<string[]>('allowlist', []);
    diagnosticsManager.updateDiagnostics(doc, allowlist);
  };

  // Run on already open text documents
  vscode.workspace.textDocuments.forEach(runDocAudit);

  // Listeners for open/change/close
  context.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument(runDocAudit),
    vscode.workspace.onDidChangeTextDocument((e) => runDocAudit(e.document)),
    vscode.workspace.onDidCloseTextDocument((doc) => diagnosticsManager.clearDocument(doc))
  );

  // Background scan of workspace files to populate the Exposed Secrets sidebar tab
  setTimeout(async () => {
    try {
      const files = await vscode.workspace.findFiles(
        '**/*.{js,ts,jsx,tsx,dart,json,py,go,java,kt,yaml,yml,env}',
        '**/{node_modules,.git,dist,out,build}/**'
      );
      for (const fileUri of files.slice(0, 100)) {
        try {
          const doc = await vscode.workspace.openTextDocument(fileUri);
          runDocAudit(doc);
        } catch {}
      }
    } catch {}
  }, 500);

  // 5. Register Code Actions Provider (Quick Fixes)
  context.subscriptions.push(
    vscode.languages.registerCodeActionsProvider('*', new VibeShieldCodeActionProvider(), {
      providedCodeActionKinds: VibeShieldCodeActionProvider.providedCodeActionKinds,
    })
  );

  // 6. Register Quick-Fix Execution Commands
  context.subscriptions.push(
    vscode.commands.registerCommand(
      'vibeshield.executeExtractToEnv',
      async (document: vscode.TextDocument, range: vscode.Range, meta: any) => {
        await executeExtractToEnv(document, range, meta, engine, diagnosticsManager);
      }
    ),
    vscode.commands.registerCommand(
      'vibeshield.ignoreFalsePositive',
      async (document: vscode.TextDocument, secretRaw: string) => {
        await ignoreFalsePositive(document, secretRaw, diagnosticsManager);
      }
    )
  );

  // 7. Auto-detect workspace environment secrets
  const autoDetectEnv = config.get<boolean>('autoDetectEnvFiles', true);
  if (autoDetectEnv && vscode.workspace.workspaceFolders) {
    for (const folder of vscode.workspace.workspaceFolders) {
      try {
        const detected = await scanWorkspaceEnvFiles(folder.uri.fsPath);
        if (detected.length > 0) {
          engine.addExactMatches(detected);
        }
      } catch {
        // Silently skip if workspace folder cannot be read
      }
    }

    const envWatcher = vscode.workspace.createFileSystemWatcher('**/{.env*,local.properties}');
    envWatcher.onDidChange(async (uri) => {
      const folder = vscode.workspace.getWorkspaceFolder(uri);
      if (folder) {
        const detected = await scanWorkspaceEnvFiles(folder.uri.fsPath);
        engine.addExactMatches(detected);
      }
    });
    context.subscriptions.push(envWatcher);
  }

  // 8. Register command: Cycle Mask Mode
  context.subscriptions.push(
    vscode.commands.registerCommand('vibeshield.cycleMaskMode', async () => {
      const nextMode = engine.cycleMode();
      await config.update('mode', nextMode, vscode.ConfigurationTarget.Global);
      statusBar.update(nextMode, sessionRedactedCount);
      vscode.window.setStatusBarMessage(
        `VibeShield: Masking mode switched to ${nextMode.toUpperCase()}`,
        2500
      );
    })
  );

  // 9. Register command: Set Mask Mode Explicitly
  context.subscriptions.push(
    vscode.commands.registerCommand('vibeshield.setMaskMode', async () => {
      const selection = await vscode.window.showQuickPick(
        [
          { label: 'partial', description: 'Partial Preview (sk_live_****9fQ2) [Recommended for Debugging]' },
          { label: 'full', description: 'Full Shape-Preserving (aa_aaaa_00aa00aa) [Airtight zero character overlap]' },
          { label: 'off', description: 'Off (Raw secret output unredacted)' },
        ],
        { placeHolder: 'Select VibeShield Secret Masking Mode' }
      );

      if (selection) {
        const chosenMode = selection.label as MaskMode;
        engine.setMode(chosenMode);
        await config.update('mode', chosenMode, vscode.ConfigurationTarget.Global);
        statusBar.update(chosenMode, sessionRedactedCount);
      }
    })
  );

  // 10. Register command: Always Treat as Secret (Right-click action)
  context.subscriptions.push(
    vscode.commands.registerCommand('vibeshield.markAsSecret', async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showWarningMessage('VibeShield: No active editor found.');
        return;
      }

      const selection = editor.selection;
      const selectedText = editor.document.getText(selection).trim();

      if (!selectedText || selectedText.length < 4) {
        vscode.window.showWarningMessage(
          'VibeShield: Selected text is too short to mark as a secret (minimum 4 characters).'
        );
        return;
      }

      const currentList = config.get<string[]>('exactSecrets', []);
      if (!currentList.includes(selectedText)) {
        const updatedList = [...currentList, selectedText];
        await config.update('exactSecrets', updatedList, vscode.ConfigurationTarget.Workspace);
        engine.addExactMatches([selectedText]);
        vscode.window.showInformationMessage(
          'VibeShield: Selection registered as a secret. It will be redacted from all debug console streams.'
        );
      } else {
        vscode.window.showInformationMessage('VibeShield: Selection is already registered in workspace secret rules.');
      }
    })
  );

  // 11. Register command: Scan Git History (Phase 2)
  context.subscriptions.push(
    vscode.commands.registerCommand('vibeshield.scanGitHistory', async () => {
      await runGitHistoryScan(outputChannel);
    })
  );

  // 12. Register command: Scan Workspace Files (Phase 2)
  context.subscriptions.push(
    vscode.commands.registerCommand('vibeshield.scanWorkspace', async () => {
      const files = await vscode.workspace.findFiles('**/*', '**/{node_modules,.git,dist,out}/**');
      let totalFindings = 0;
      const allowlist = config.get<string[]>('allowlist', []);

      for (const fileUri of files) {
        try {
          const doc = await vscode.workspace.openTextDocument(fileUri);
          const diags = scanTextForSecrets(doc.getText(), doc.fileName, { allowlist });
          if (diags.length > 0) {
            totalFindings += diags.length;
            diagnosticsManager.updateDiagnostics(doc, allowlist);
          }
        } catch {
          // Skip unreadable files
        }
      }

      vscode.window.showInformationMessage(
        `VibeShield: Workspace scan complete. Found ${totalFindings} secret issue(s) across ${files.length} files.`
      );
    })
  );
  // 13. Register command: Open Local Console Dashboard & MCP Server (Phase 3)
  context.subscriptions.push(
    vscode.commands.registerCommand('vibeshield.openConsole', async () => {
      if (!consoleServer) {
        consoleServer = new ConsoleServer();
      }
      try {
        const info = await consoleServer.start();
        await vscode.env.openExternal(vscode.Uri.parse(info.url));
        vscode.window.showInformationMessage(
          `VibeShield: Local Console active at http://${info.host}:${info.port} (MCP endpoint: /mcp)`
        );
      } catch (err: any) {
        vscode.window.showErrorMessage(`Failed to start VibeShield Console: ${err.message}`);
      }
    })
  );

  // 14. Register command: Sync AI-Ignore Files (Phase 4)
  const runAiIgnoreSync = async () => {
    if (!vscode.workspace.workspaceFolders) return;
    for (const folder of vscode.workspace.workspaceFolders) {
      await syncAiIgnoreFiles(folder.uri.fsPath);
    }
  };

  // Run on startup
  runAiIgnoreSync().catch(() => {});

  context.subscriptions.push(
    vscode.commands.registerCommand('vibeshield.syncAiIgnoreFiles', async () => {
      if (!vscode.workspace.workspaceFolders) {
        vscode.window.showErrorMessage('VibeShield: No open workspace folder.');
        return;
      }
      for (const folder of vscode.workspace.workspaceFolders) {
        const res = await syncAiIgnoreFiles(folder.uri.fsPath);
        vscode.window.showInformationMessage(
          `VibeShield: Synchronized AI-ignore files (.cursorignore, .aiexclude, .copilotignore, .claudeignore). Updated: ${res.updatedTargets.length} file(s).`
        );
      }
    })
  );
  // 15. Screen-share / recording detection auto-escalation (Phase 6)
  screenShareMonitor = new ScreenShareMonitor(engine, statusBar, {
    onEscalate: (app) => {
      vscode.window.showInformationMessage(
        `VibeShield: Screen-sharing software detected (${app}). Auto-escalated to FULL shape-masking.`
      );
    },
    onDeescalate: (mode) => {
      vscode.window.showInformationMessage(
        `VibeShield: Screen-sharing ended. Restored masking mode to ${mode.toUpperCase()}.`
      );
    },
  });
  screenShareMonitor.start(5000);
  context.subscriptions.push({ dispose: () => screenShareMonitor?.stop() });
}

export async function deactivate(): Promise<void> {
  if (statusBar) {
    statusBar.dispose();
  }
  if (consoleServer) {
    await consoleServer.stop();
  }
  if (screenShareMonitor) {
    screenShareMonitor.stop();
  }
}
