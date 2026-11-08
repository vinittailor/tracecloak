import * as vscode from 'vscode';
import { MaskMode } from '@vibeshield/core';

export class VibeShieldStatusBar {
  private statusBarItem: vscode.StatusBarItem;

  constructor() {
    this.statusBarItem = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Right,
      100
    );
    this.statusBarItem.command = 'vibeshield.cycleMaskMode';
  }

  public update(mode: MaskMode, redactedCount = 0): void {
    let icon = '$(shield)';
    let text = 'VibeShield: Partial';
    let tooltip = 'VibeShield Secret Redaction: Partial Preview Mode (Click or Ctrl+Alt+S to cycle)';

    switch (mode) {
      case 'off':
        icon = '$(shield)';
        text = 'VibeShield: Off';
        tooltip = 'VibeShield Secret Redaction: OFF (Click or Ctrl+Alt+S to activate)';
        break;
      case 'partial':
        icon = '$(shield)';
        text = 'VibeShield: Partial';
        tooltip = 'VibeShield Secret Redaction: Partial Preview Mode (Click or Ctrl+Alt+S to cycle to Full)';
        break;
      case 'full':
        icon = '$(lock)';
        text = 'VibeShield: Full';
        tooltip = 'VibeShield Secret Redaction: Full Shape-Masking (Airtight zero-overlap protection)';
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

