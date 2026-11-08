import * as vscode from 'vscode';
import { scanTextForSecrets, AuditDiagnostic } from '@vibeshield/core';

// Maps VS Code Diagnostic to AuditDiagnostic metadata for QuickFixes
export const diagnosticMetadataMap = new WeakMap<vscode.Diagnostic, AuditDiagnostic>();

export class VibeShieldDiagnosticsManager {
  private diagnosticCollection: vscode.DiagnosticCollection;
  private onDidUpdateDiagnostics?: (uri: vscode.Uri, rawDiags: AuditDiagnostic[]) => void;

  constructor(onDidUpdateDiagnostics?: (uri: vscode.Uri, rawDiags: AuditDiagnostic[]) => void) {
    this.diagnosticCollection = vscode.languages.createDiagnosticCollection('vibeshield');
    this.onDidUpdateDiagnostics = onDidUpdateDiagnostics;
  }

  public setOnUpdateListener(listener: (uri: vscode.Uri, rawDiags: AuditDiagnostic[]) => void): void {
    this.onDidUpdateDiagnostics = listener;
  }

  public getCollection(): vscode.DiagnosticCollection {
    return this.diagnosticCollection;
  }

  public updateDiagnostics(document: vscode.TextDocument, allowlist: string[] = []): void {
    if (document.uri.scheme !== 'file') return;

    const text = document.getText();
    const rawDiags = scanTextForSecrets(text, document.fileName, { allowlist });
    const vscodeDiags: vscode.Diagnostic[] = [];

    for (const d of rawDiags) {
      const range = new vscode.Range(
        new vscode.Position(d.line, d.character),
        new vscode.Position(d.line, d.character + d.length)
      );

      // Two distinct severity levels:
      // Confirmed pattern match = Error (high confidence)
      // Entropy flagged = Warning (heuristic/entropy)
      const severity =
        d.confidence === 'confirmed'
          ? vscode.DiagnosticSeverity.Error
          : vscode.DiagnosticSeverity.Warning;

      const message = `VibeShield [${d.cwe}]: ${d.ruleName} (${d.confidence === 'confirmed' ? 'Confirmed match' : 'Entropy flagged'}) — ${d.preview}`;

      const vsDiag = new vscode.Diagnostic(range, message, severity);
      vsDiag.code = d.cwe;
      vsDiag.source = 'VibeShield';

      diagnosticMetadataMap.set(vsDiag, d);
      vscodeDiags.push(vsDiag);
    }

    this.diagnosticCollection.set(document.uri, vscodeDiags);
    this.onDidUpdateDiagnostics?.(document.uri, rawDiags);
  }

  public clearDocument(document: vscode.TextDocument): void {
    this.diagnosticCollection.delete(document.uri);
    this.onDidUpdateDiagnostics?.(document.uri, []);
  }

  public dispose(): void {
    this.diagnosticCollection.clear();
    this.diagnosticCollection.dispose();
  }
}

