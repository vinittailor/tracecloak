import * as vscode from 'vscode';
import { scanTextForSecrets, AuditDiagnostic } from '@tracecloak/core';

// Maps VS Code Diagnostic to AuditDiagnostic metadata for QuickFixes
export const diagnosticMetadataMap = new WeakMap<vscode.Diagnostic, AuditDiagnostic>();

export class TraceCloakDiagnosticsManager {
  private diagnosticCollection: vscode.DiagnosticCollection;
  private enabled = true;
  private onDidUpdateDiagnostics?: (uri: vscode.Uri, rawDiags: AuditDiagnostic[]) => void;

  constructor(onDidUpdateDiagnostics?: (uri: vscode.Uri, rawDiags: AuditDiagnostic[]) => void) {
    this.diagnosticCollection = vscode.languages.createDiagnosticCollection('tracecloak');
    this.onDidUpdateDiagnostics = onDidUpdateDiagnostics;
  }

  public setOnUpdateListener(listener: (uri: vscode.Uri, rawDiags: AuditDiagnostic[]) => void): void {
    this.onDidUpdateDiagnostics = listener;
  }

  /** While off, no file is checked and results from a scan still running are dropped. */
  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.diagnosticCollection.clear();
  }

  public getCollection(): vscode.DiagnosticCollection {
    return this.diagnosticCollection;
  }

  public updateDiagnostics(document: vscode.TextDocument, allowlist: string[] = []): number {
    if (document.uri.scheme !== 'file') return 0;
    return this.updateDiagnosticsFromText(
      document.uri,
      document.getText(),
      document.fileName,
      allowlist
    );
  }

  public updateDiagnosticsFromText(
    uri: vscode.Uri,
    text: string,
    fileName: string,
    allowlist: string[] = []
  ): number {
    if (!this.enabled || uri.scheme !== 'file') return 0;

    const rawDiags = scanTextForSecrets(text, fileName, { allowlist });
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

      const message = `TraceCloak [${d.cwe}]: ${d.ruleName} (${d.confidence === 'confirmed' ? 'Confirmed match' : 'Entropy flagged'}) — ${d.preview}`;

      const vsDiag = new vscode.Diagnostic(range, message, severity);
      vsDiag.code = d.cwe;
      vsDiag.source = 'TraceCloak';

      diagnosticMetadataMap.set(vsDiag, d);
      vscodeDiags.push(vsDiag);
    }

    this.diagnosticCollection.set(uri, vscodeDiags);
    this.onDidUpdateDiagnostics?.(uri, rawDiags);
    return rawDiags.length;
  }

  public clearUri(uri: vscode.Uri): void {
    this.diagnosticCollection.delete(uri);
    this.onDidUpdateDiagnostics?.(uri, []);
  }

  public clearDocument(document: vscode.TextDocument): void {
    this.clearUri(document.uri);
  }

  public dispose(): void {
    this.diagnosticCollection.clear();
    this.diagnosticCollection.dispose();
  }
}

