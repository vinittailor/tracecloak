import * as vscode from 'vscode';
import { MaskMode } from '@tracecloak/core';

export class TraceCloakStatusBar {
  private statusBarItem: vscode.StatusBarItem;

  constructor() {
    this.statusBarItem = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Right,
      100
    );
    this.statusBarItem.command = 'tracecloak.cycleMaskMode';
  }

  public update(mode: MaskMode, redactedCount = 0): void {
    let icon = '$(shield)';
    let text = 'TraceCloak: Partial';
    let tooltip = 'TraceCloak Secret Redaction: Partial Preview Mode (Click or Ctrl+Alt+S to cycle)';

    switch (mode) {
      case 'off':
        icon = '$(shield)';
        text = 'TraceCloak: Off';
        tooltip = 'TraceCloak Secret Redaction: OFF (Click or Ctrl+Alt+S to activate)';
        break;
      case 'partial':
        icon = '$(shield)';
        text = 'TraceCloak: Partial';
        tooltip = 'TraceCloak Secret Redaction: Partial Preview Mode (Click or Ctrl+Alt+S to cycle to Full)';
        break;
      case 'full':
        icon = '$(lock)';
        text = 'TraceCloak: Full';
        tooltip = 'TraceCloak Secret Redaction: Full Shape-Masking (Airtight zero-overlap protection)';
        break;
    }

    if (redactedCount > 0) {
      this.statusBarItem.text = `${icon} ${text} (${redactedCount})`;
    } else {
      this.statusBarItem.text = `${icon} ${text}`;
    }

    this.statusBarItem.tooltip = tooltip;
    this.statusBarItem.show();
  }

  public dispose(): void {
    this.statusBarItem.dispose();
  }
}

