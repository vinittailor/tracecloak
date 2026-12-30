import * as vscode from 'vscode';
import * as path from 'path';
import { AuditDiagnostic } from '@tracecloak/core';

export class TraceCloakTreeItem extends vscode.TreeItem {
  constructor(
    public readonly label: string,
    public readonly collapsibleState: vscode.TreeItemCollapsibleState,
    public readonly itemType: 'file' | 'secret',
    public readonly filePath?: string,
    public readonly diagnostic?: AuditDiagnostic,
    public readonly fileUri?: vscode.Uri
  ) {
    super(label, collapsibleState);

    if (itemType === 'file') {
      this.iconPath = vscode.ThemeIcon.File;
      this.contextValue = 'fileItem';
      this.tooltip = filePath;
    } else if (itemType === 'secret' && diagnostic && fileUri) {
      this.iconPath = diagnostic.confidence === 'confirmed'
        ? new vscode.ThemeIcon('shield', new vscode.ThemeColor('errorForeground'))
        : new vscode.ThemeIcon('key', new vscode.ThemeColor('editorWarning.foreground'));
      this.contextValue = 'secretItem';
      this.description = `Line ${diagnostic.line + 1} • ${diagnostic.ruleName}`;
      this.tooltip = `Variable: ${diagnostic.variableName}\nRule: ${diagnostic.ruleName} (${diagnostic.cwe})\nMasked: ${diagnostic.preview}\nSuggested .env: ${diagnostic.suggestedEnvKey}\nClick to jump to line in editor`;

      this.command = {
        command: 'vscode.open',
        title: 'Open File',
        arguments: [
          fileUri,
          {
            selection: new vscode.Range(
              diagnostic.line,
              diagnostic.character,
              diagnostic.line,
              diagnostic.character + diagnostic.length
            ),
          },
        ],
      };
    }
  }
}

export class TraceCloakAuditTreeProvider implements vscode.TreeDataProvider<TraceCloakTreeItem> {
  private _onDidChangeTreeData: vscode.EventEmitter<TraceCloakTreeItem | undefined | void> =
    new vscode.EventEmitter<TraceCloakTreeItem | undefined | void>();
  readonly onDidChangeTreeData: vscode.Event<TraceCloakTreeItem | undefined | void> =
    this._onDidChangeTreeData.event;

  private findingsByFile = new Map<string, { uri: vscode.Uri; findings: AuditDiagnostic[] }>();
  private enabled = true;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.findingsByFile.clear();
    this.refresh();
  }

  public refresh(): void {
    this._onDidChangeTreeData.fire();
  }

  public updateFileFindings(uri: vscode.Uri, findings: AuditDiagnostic[]): void {
    const key = uri.fsPath;
    if (findings.length === 0) {
      this.findingsByFile.delete(key);
    } else {
      this.findingsByFile.set(key, { uri, findings });
    }
    this.refresh();
  }

  public clearAll(): void {
    this.findingsByFile.clear();
    this.refresh();
  }

  public getAllFindings(): Array<{ uri: vscode.Uri; findings: AuditDiagnostic[] }> {
    return Array.from(this.findingsByFile.values());
  }

  public getTreeItem(element: TraceCloakTreeItem): vscode.TreeItem {
    return element;
  }

  public getChildren(element?: TraceCloakTreeItem): Thenable<TraceCloakTreeItem[]> {
    if (!element && !this.enabled) {
      const offItem = new TraceCloakTreeItem(
        'File checking is off. Click to turn it on.',
        vscode.TreeItemCollapsibleState.None,
        'file'
      );
      offItem.iconPath = new vscode.ThemeIcon('eye-closed');
      offItem.contextValue = undefined;
      offItem.command = { command: 'tracecloak.turnOnFileCheck', title: 'Turn On File Checking' };
      return Promise.resolve([offItem]);
    }

    if (!element) {
      // Root level: return list of files containing exposed secrets
      if (this.findingsByFile.size === 0) {
        const cleanItem = new TraceCloakTreeItem(
          'No exposed secrets detected (clean)',
          vscode.TreeItemCollapsibleState.None,
          'file'
        );
        cleanItem.iconPath = new vscode.ThemeIcon('check', new vscode.ThemeColor('charts.green'));
        return Promise.resolve([cleanItem]);
      }

      const fileItems: TraceCloakTreeItem[] = [];
      for (const [fsPath, data] of this.findingsByFile.entries()) {
        const relPath = vscode.workspace.asRelativePath(fsPath);
        const count = data.findings.length;
        const item = new TraceCloakTreeItem(
          `${relPath} (${count} exposed)`,
          vscode.TreeItemCollapsibleState.Expanded,
          'file',
          fsPath,
          undefined,
          data.uri
        );
        fileItems.push(item);
      }
      return Promise.resolve(fileItems);
    }

    if (element.itemType === 'file' && element.filePath) {
      // Child level: return individual secrets for this file
      const data = this.findingsByFile.get(element.filePath);
      if (!data) return Promise.resolve([]);

      const items = data.findings.map((f) => {
        const label = `Variable "${f.variableName}": ${f.preview}`;
        return new TraceCloakTreeItem(
          label,
          vscode.TreeItemCollapsibleState.None,
          'secret',
          element.filePath,
          f,
          data.uri
        );
      });

      return Promise.resolve(items);
    }

    return Promise.resolve([]);
  }
}

