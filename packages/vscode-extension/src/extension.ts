import * as vscode from 'vscode';
import * as fs from 'node:fs';
import { RedactionEngine, MaskMode, syncAiIgnoreFiles } from '@tracecloak/core';
import { ConsoleServer } from '@tracecloak/console';
import { TraceCloakDebugTrackerFactory } from './tracker.js';
import { TraceCloakStatusBar } from './statusBar.js';
import { scanWorkspaceEnvFiles } from './envScanner.js';
import { TraceCloakDiagnosticsManager } from './diagnostics.js';
import { TraceCloakAuditTreeProvider } from './treeView.js';
import { FileCheckSwitch } from './fileCheckSwitch.js';
import {
  TraceCloakCodeActionProvider,
  executeExtractToEnv,
  ignoreFalsePositive,
} from './codeActions.js';
import { runGitHistoryScan } from './gitAudit.js';
import { ScreenShareMonitor } from './screenShareDetector.js';
import { redactForAiChat, CopyMaskMode } from './aiCopy.js';
import { findEnvValueRanges, isCloakableEnvFile } from './envCloak.js';

let engine: RedactionEngine;
let statusBar: TraceCloakStatusBar;
let diagnosticsManager: TraceCloakDiagnosticsManager;
let outputChannel: vscode.OutputChannel;
let consoleServer: ConsoleServer | null = null;
let screenShareMonitor: ScreenShareMonitor | null = null;
let envCloakDecoration: vscode.TextEditorDecorationType | null = null;
let envCloakEnabled = true;
let sessionRedactedCount = 0;

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  const config = vscode.workspace.getConfiguration('tracecloak');
  const initialMode = config.get<MaskMode>('mode', 'partial');
  const initialExactSecrets = config.get<string[]>('exactSecrets', []);
  const initialSensitiveKeys = config.get<string[]>('sensitiveKeys', []);
  envCloakEnabled = config.get<boolean>('cloakEnvFiles', true);

  outputChannel = vscode.window.createOutputChannel('TraceCloak Audit Report');
  context.subscriptions.push(outputChannel);

  const debugRedactionHistory: Array<{
    ruleId: string;
    ruleName: string;
    category: string;
    severity: string;
    confidence: string;
    cwe: string;
    preview: string;
    maskedLength: number;
    source: string;
    timestamp: number;
  }> = [];

  // 1. Initialize core redaction engine
  engine = new RedactionEngine({
    defaultMode: initialMode,
    exactMatches: initialExactSecrets,
    sensitiveKeys: initialSensitiveKeys,
    onRedact: (event) => {
      sessionRedactedCount++;
      statusBar.update(engine.getMode(), sessionRedactedCount);
      const record = {
        ruleId: event.ruleId,
        ruleName: event.ruleName,
        category: event.category,
        severity: event.severity,
        confidence: event.confidence,
        cwe: event.cwe,
        preview: event.preview,
        maskedLength: event.maskedLength,
        source: 'debug-console',
        timestamp: Date.now(),
      };
      debugRedactionHistory.push(record);
      if (debugRedactionHistory.length > 500) {
        debugRedactionHistory.shift();
      }
      if (consoleServer) {
        consoleServer.getBuffer().add(record);
      }
    },
  });

  // 2. Initialize and display status bar item
  statusBar = new TraceCloakStatusBar();
  statusBar.update(engine.getMode(), sessionRedactedCount);
  context.subscriptions.push(statusBar);

  // 3. Register DAP tracker factory for all debug sessions
  const trackerFactory = new TraceCloakDebugTrackerFactory(engine);
  context.subscriptions.push(
    vscode.debug.registerDebugAdapterTrackerFactory('*', trackerFactory)
  );

  // 4. Initialize Diagnostics Manager and Tree Provider for Exposed Secrets Tab
  const treeProvider = new TraceCloakAuditTreeProvider();
  const treeView = vscode.window.createTreeView('tracecloak.exposedSecretsView', {
    treeDataProvider: treeProvider,
    showCollapseAll: true,
  });
  context.subscriptions.push(treeView);

  diagnosticsManager = new TraceCloakDiagnosticsManager((uri, rawDiags) => {
    treeProvider.updateFileFindings(uri, rawDiags);
  });
  context.subscriptions.push(diagnosticsManager);

  const showFileCheckState = (on: boolean): void => {
    diagnosticsManager.setEnabled(on);
    treeProvider.setEnabled(on);
    // Own context key, not `config.tracecloak.scanFiles`: see FileCheckSwitch.
    vscode.commands.executeCommand('setContext', 'tracecloak.fileCheckOff', !on);
  };
  const fileCheck = new FileCheckSwitch(context.globalState, (on) => {
    showFileCheckState(on);
    if (on) {
      scanWorkspaceFiles()
        .then(() => vscode.workspace.textDocuments.forEach(runDocAudit))
        .catch(() => {});
    } else {
      syncAuditFindingsToConsole();
    }
  });
  const isFileCheckOn = (): boolean => fileCheck.isOn();
  showFileCheckState(isFileCheckOn());

  const isIgnoredPath = (uri: vscode.Uri): boolean => {
    const ignored = vscode.workspace.getConfiguration('tracecloak').get<string[]>('ignoredPaths', []);
    if (ignored.length === 0) return false;
    const rel = vscode.workspace.asRelativePath(uri, false).replace(/\\/g, '/').toLowerCase();
    return ignored.some((p) => {
      const norm = p.trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '').toLowerCase();
      return norm.length > 0 && (rel === norm || rel.startsWith(`${norm}/`));
    });
  };

  // Audit open text documents in real time
  const runDocAudit = (doc: vscode.TextDocument) => {
    if (!isFileCheckOn()) return;
    if (isIgnoredPath(doc.uri)) {
      diagnosticsManager.clearUri(doc.uri);
      return;
    }
    const allowlist = vscode.workspace.getConfiguration('tracecloak').get<string[]>('allowlist', []);
    diagnosticsManager.updateDiagnostics(doc, allowlist);
  };

  // Run on already open text documents
  vscode.workspace.textDocuments.forEach(runDocAudit);

  // Listeners for open/change (keep findings in sidebar even after closing files;
  // only clear if a file is deleted from disk).
  const deleteWatcher = vscode.workspace.createFileSystemWatcher('**/*');
  deleteWatcher.onDidDelete((uri) => diagnosticsManager.clearUri(uri));

  context.subscriptions.push(
    deleteWatcher,
    vscode.workspace.onDidOpenTextDocument(runDocAudit),
    vscode.workspace.onDidChangeTextDocument((e) => runDocAudit(e.document))
  );

  const WORKSPACE_SCAN_GLOB =
    '**/*.{js,ts,jsx,tsx,dart,py,go,java,kt,cs,rb,php,rs,swift,json,yaml,yml,toml,xml,properties,plist,env,sh}';
  const WORKSPACE_EXCLUDE_GLOB =
    '**/{node_modules,.git,dist,out,build,.dart_tool,.gradle,.idea,.vscode,target,Pods,*.xcworkspace,*.xcodeproj,pnpm-lock.yaml,package-lock.json}/**';

  const scanWorkspaceFiles = async (maxFiles = 2000): Promise<{ scanned: number; findings: number }> => {
    treeProvider.clearAll();
    diagnosticsManager.getCollection().clear();
    if (!isFileCheckOn()) return { scanned: 0, findings: 0 };

    const files = await vscode.workspace.findFiles(WORKSPACE_SCAN_GLOB, WORKSPACE_EXCLUDE_GLOB);
    const allowlist = vscode.workspace.getConfiguration('tracecloak').get<string[]>('allowlist', []);
    const targets = files.filter((uri) => !isIgnoredPath(uri)).slice(0, maxFiles);
    let totalFindings = 0;

    // Read in parallel batches of 50 without opening editor documents
    const batchSize = 50;
    for (let i = 0; i < targets.length; i += batchSize) {
      if (!isFileCheckOn()) break; // Switched off while scanning
      const batch = targets.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (fileUri) => {
          try {
            const stat = await fs.promises.stat(fileUri.fsPath);
            if (stat.size > 512 * 1024) return; // Skip huge generated files > 512 KB
            const text = await fs.promises.readFile(fileUri.fsPath, 'utf-8');
            totalFindings += diagnosticsManager.updateDiagnosticsFromText(
              fileUri,
              text,
              fileUri.fsPath,
              allowlist
            );
          } catch {
            // Skip unreadable files
          }
        })
      );
    }

    return { scanned: targets.length, findings: totalFindings };
  };

  // Background scan of workspace files on startup so the Exposed Secrets sidebar
  // shows all project leaks immediately without needing to open each file.
  setTimeout(() => {
    scanWorkspaceFiles().catch(() => {});
  }, 300);

  // 5. Register Code Actions Provider (Quick Fixes)
  context.subscriptions.push(
    vscode.languages.registerCodeActionsProvider('*', new TraceCloakCodeActionProvider(), {
      providedCodeActionKinds: TraceCloakCodeActionProvider.providedCodeActionKinds,
    })
  );

  // 6. Register Quick-Fix Execution Commands
  context.subscriptions.push(
    vscode.commands.registerCommand(
      'tracecloak.executeExtractToEnv',
      async (document: vscode.TextDocument, range: vscode.Range, meta: any) => {
        await executeExtractToEnv(document, range, meta, engine, diagnosticsManager);
      }
    ),
    vscode.commands.registerCommand(
      'tracecloak.ignoreFalsePositive',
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
    vscode.commands.registerCommand('tracecloak.cycleMaskMode', async () => {
      const nextMode = engine.cycleMode();
      await config.update('mode', nextMode, vscode.ConfigurationTarget.Global);
      statusBar.update(nextMode, sessionRedactedCount);
      vscode.window.setStatusBarMessage(
        `TraceCloak: Masking mode switched to ${nextMode.toUpperCase()}`,
        2500
      );
    })
  );

  // 9. Register command: Set Mask Mode Explicitly
  context.subscriptions.push(
    vscode.commands.registerCommand('tracecloak.setMaskMode', async () => {
      const selection = await vscode.window.showQuickPick(
        [
          { label: 'partial', description: 'Partial Preview (sk_live_****9fQ2) [Recommended for Debugging]' },
          { label: 'full', description: 'Full Shape-Preserving (aa_aaaa_00aa00aa) [Airtight zero character overlap]' },
          { label: 'off', description: 'Off (Raw secret output unredacted)' },
        ],
        { placeHolder: 'Select TraceCloak Secret Masking Mode' }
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
    vscode.commands.registerCommand('tracecloak.markAsSecret', async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showWarningMessage('TraceCloak: No active editor found.');
        return;
      }

      const selection = editor.selection;
      const selectedText = editor.document.getText(selection).trim();

      if (!selectedText || selectedText.length < 4) {
        vscode.window.showWarningMessage(
          'TraceCloak: Selected text is too short to mark as a secret (minimum 4 characters).'
        );
        return;
      }

      const currentList = config.get<string[]>('exactSecrets', []);
      if (!currentList.includes(selectedText)) {
        const updatedList = [...currentList, selectedText];
        await config.update('exactSecrets', updatedList, vscode.ConfigurationTarget.Workspace);
        engine.addExactMatches([selectedText]);
        vscode.window.showInformationMessage(
          'TraceCloak: Selection registered as a secret. It will be redacted from all debug console streams.'
        );
      } else {
        vscode.window.showInformationMessage('TraceCloak: Selection is already registered in workspace secret rules.');
      }
    })
  );

  // 11. Register command: Scan Git History (Phase 2)
  context.subscriptions.push(
    vscode.commands.registerCommand('tracecloak.scanGitHistory', async () => {
      await runGitHistoryScan(outputChannel);
    })
  );

  // 12. Register command: Scan Workspace Files (Phase 2)
  context.subscriptions.push(
    vscode.commands.registerCommand('tracecloak.scanWorkspace', async () => {
      if (!isFileCheckOn()) {
        const choice = await vscode.window.showInformationMessage(
          'TraceCloak: File checking is off.',
          'Turn On'
        );
        if (choice === 'Turn On') await setFileCheck(true);
        return;
      }
      const { scanned, findings } = await vscode.window.withProgress(
        {
          location: { viewId: 'tracecloak.exposedSecretsView' },
          title: 'Scanning workspace for secrets...',
        },
        () => scanWorkspaceFiles(5000)
      );
      vscode.window.showInformationMessage(
        `TraceCloak: Workspace scan complete. Found ${findings} secret issue(s) across ${scanned} files.`
      );
    })
  );

  // 12a. Register commands: Turn file checking on / off
  const setFileCheck = async (on: boolean): Promise<void> => {
    await fileCheck.set(on);
    vscode.window.setStatusBarMessage(
      on
        ? 'TraceCloak: File checking is on'
        : 'TraceCloak: File checking is off. Debug output is still masked.',
      4000
    );
  };
  context.subscriptions.push(
    vscode.commands.registerCommand('tracecloak.turnOnFileCheck', () => setFileCheck(true)),
    vscode.commands.registerCommand('tracecloak.turnOffFileCheck', () => setFileCheck(false))
  );

  // 12b. Register command: Ignore / Dismiss a file path from the Exposed Secrets view
  context.subscriptions.push(
    vscode.commands.registerCommand('tracecloak.dismissFile', async (item?: { fileUri?: vscode.Uri }) => {
      if (!item?.fileUri) return;
      const rel = vscode.workspace.asRelativePath(item.fileUri, false).replace(/\\/g, '/');
      const config = vscode.workspace.getConfiguration('tracecloak');
      const ignored = config.get<string[]>('ignoredPaths', []);
      if (!ignored.includes(rel)) {
        await config.update('ignoredPaths', [...ignored, rel], vscode.ConfigurationTarget.Workspace);
      }
      diagnosticsManager.clearUri(item.fileUri);
      vscode.window.showInformationMessage(`TraceCloak: Ignored "${rel}" in secret scans.`);
    })
  );

  const syncAuditFindingsToConsole = () => {
    if (!consoleServer) return;
    const buffer = consoleServer.getBuffer();
    buffer.removeBySource('static-audit');
    for (const { uri, findings } of treeProvider.getAllFindings()) {
      const rel = vscode.workspace.asRelativePath(uri, false).replace(/\\/g, '/');
      for (const d of findings) {
        buffer.add({
          ruleId: d.ruleId,
          ruleName: d.ruleName,
          category: d.category,
          severity: d.severity,
          confidence: d.confidence,
          cwe: d.cwe,
          preview: `${rel}:${d.line + 1} (${d.preview})`,
          maskedLength: d.length,
          source: 'static-audit',
        });
      }
    }
  };

  // 13. Register command: Open Local Console Dashboard & MCP Server (Phase 3)
  context.subscriptions.push(
    vscode.commands.registerCommand('tracecloak.openConsole', async () => {
      if (!consoleServer) {
        consoleServer = new ConsoleServer();
        for (const rec of debugRedactionHistory) {
          consoleServer.getBuffer().add(rec);
        }
      }
      syncAuditFindingsToConsole();
      try {
        const info = await consoleServer.start();
        await vscode.env.openExternal(vscode.Uri.parse(info.url));
        const choice = await vscode.window.showInformationMessage(
          `TraceCloak: Local Console active at http://${info.host}:${info.port} (MCP endpoint: /mcp)`,
          'Stop Console'
        );
        if (choice === 'Stop Console') {
          await vscode.commands.executeCommand('tracecloak.stopConsole');
        }
      } catch (err: any) {
        vscode.window.showErrorMessage(`Failed to start TraceCloak Console: ${err.message}`);
      }
    })
  );

  // 13b. Register command: Stop Local Console Dashboard & MCP Server
  context.subscriptions.push(
    vscode.commands.registerCommand('tracecloak.stopConsole', async () => {
      if (consoleServer) {
        await consoleServer.stop();
        vscode.window.showInformationMessage('TraceCloak: Local Console stopped.');
      } else {
        vscode.window.showInformationMessage('TraceCloak: Local Console is not running.');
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
    vscode.commands.registerCommand('tracecloak.syncAiIgnoreFiles', async () => {
      if (!vscode.workspace.workspaceFolders) {
        vscode.window.showErrorMessage('TraceCloak: No open workspace folder.');
        return;
      }
      for (const folder of vscode.workspace.workspaceFolders) {
        const res = await syncAiIgnoreFiles(folder.uri.fsPath);
        vscode.window.showInformationMessage(
          `TraceCloak: Synchronized AI guardrails (.cursorignore, .aiignore, .aiexclude, .codeiumignore, .claude/settings.json, etc.). Updated: ${res.updatedTargets.length} file(s).`
        );
      }
    })
  );

  // 15. Register command: Copy AI-Safe (Masked) for Chat Pastes
  context.subscriptions.push(
    vscode.commands.registerCommand('tracecloak.copyAiSafe', async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showWarningMessage('TraceCloak: No active editor found.');
        return;
      }

      const rawText = editor.selection.isEmpty
        ? editor.document.getText()
        : editor.document.getText(editor.selection);

      if (!rawText) {
        return;
      }

      const copyMode = vscode.workspace
        .getConfiguration('tracecloak')
        .get<CopyMaskMode>('copyMaskMode', 'follow');
      const { maskedText, redactedCount } = redactForAiChat(rawText, engine, copyMode);
      await vscode.env.clipboard.writeText(maskedText);
      vscode.window.setStatusBarMessage(
        redactedCount > 0
          ? `TraceCloak: Copied AI-safe text (${redactedCount} secret(s) masked)`
          : 'TraceCloak: Copied AI-safe text (no secrets found)',
        3000
      );
    })
  );

  // 16. Visual .env Cloak in Editor (for screen-sharing & screenshots)
  envCloakDecoration = vscode.window.createTextEditorDecorationType({
    opacity: '0',
    letterSpacing: '-100vw',
    after: {
      contentText: '••••••••',
      color: new vscode.ThemeColor('editorCodeLens.foreground'),
    },
  });
  context.subscriptions.push(envCloakDecoration);

  const applyEnvCloak = (editor: vscode.TextEditor | undefined) => {
    if (!editor || !envCloakDecoration) return;
    if (!envCloakEnabled || !isCloakableEnvFile(editor.document.fileName)) {
      editor.setDecorations(envCloakDecoration, []);
      return;
    }
    const ranges = findEnvValueRanges(editor.document.getText()).map(
      (r) => new vscode.Range(r.line, r.startChar, r.line, r.endChar)
    );
    editor.setDecorations(envCloakDecoration, ranges);
  };

  const refreshAllVisibleEnvCloaks = () => {
    vscode.window.visibleTextEditors.forEach(applyEnvCloak);
  };

  refreshAllVisibleEnvCloaks();
  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor(applyEnvCloak),
    vscode.window.onDidChangeVisibleTextEditors(refreshAllVisibleEnvCloaks),
    vscode.workspace.onDidChangeTextDocument((e) => {
      const active = vscode.window.activeTextEditor;
      if (active && active.document === e.document) {
        applyEnvCloak(active);
      }
    }),
    vscode.commands.registerCommand('tracecloak.toggleEnvCloak', async () => {
      envCloakEnabled = !envCloakEnabled;
      await vscode.workspace
        .getConfiguration('tracecloak')
        .update('cloakEnvFiles', envCloakEnabled, vscode.ConfigurationTarget.Global);
      refreshAllVisibleEnvCloaks();
      vscode.window.setStatusBarMessage(
        `TraceCloak: .env Visual Cloak ${envCloakEnabled ? 'ENABLED' : 'DISABLED'}`,
        2500
      );
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (!e.affectsConfiguration('tracecloak')) return;
      const updated = vscode.workspace.getConfiguration('tracecloak');
      if (e.affectsConfiguration('tracecloak.mode')) {
        const nextMode = updated.get<MaskMode>('mode', 'partial');
        engine.setMode(nextMode);
        statusBar.update(nextMode, sessionRedactedCount);
      }
      if (e.affectsConfiguration('tracecloak.sensitiveKeys')) {
        engine.setSensitiveKeys(updated.get<string[]>('sensitiveKeys', []));
      }
      if (e.affectsConfiguration('tracecloak.exactSecrets')) {
        engine.addExactMatches(updated.get<string[]>('exactSecrets', []));
      }
      if (e.affectsConfiguration('tracecloak.scanFiles')) {
        fileCheck.settingChanged();
      }
      if (e.affectsConfiguration('tracecloak.cloakEnvFiles')) {
        envCloakEnabled = updated.get<boolean>('cloakEnvFiles', true);
        refreshAllVisibleEnvCloaks();
      }
    })
  );

  fileCheck.savePending().catch(() => {});

  // 17. Screen-share / recording detection auto-escalation (Phase 6)
  screenShareMonitor = new ScreenShareMonitor(engine, statusBar, {
    onEscalate: (app) => {
      vscode.window.showInformationMessage(
        `TraceCloak: Screen-sharing software detected (${app}). Auto-escalated to FULL shape-masking.`
      );
    },
    onDeescalate: (mode) => {
      vscode.window.showInformationMessage(
        `TraceCloak: Screen-sharing ended. Restored masking mode to ${mode.toUpperCase()}.`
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
