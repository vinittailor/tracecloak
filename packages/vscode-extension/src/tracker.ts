import type * as vscode from 'vscode';
import { RedactionEngine } from '@tracecloak/core';

export class TraceCloakDebugTracker implements vscode.DebugAdapterTracker {
  constructor(
    private session: vscode.DebugSession,
    private engine: RedactionEngine
  ) {}

  public onDidSendMessage(message: any): void {
    if (
      message &&
      message.type === 'event' &&
      message.event === 'output' &&
      message.body &&
      typeof message.body.output === 'string'
    ) {
      const originalText = message.body.output;
      const result = this.engine.redact(originalText);

      if (result.redactedCount > 0) {
        // Mutate message output before VS Code Debug Console prints it
        message.body.output = result.text;
      }
    }
  }
}

export class TraceCloakDebugTrackerFactory implements vscode.DebugAdapterTrackerFactory {
  constructor(private engine: RedactionEngine) {}

  public createDebugAdapterTracker(session: vscode.DebugSession): vscode.DebugAdapterTracker {
    return new TraceCloakDebugTracker(session, this.engine);
  }
}

