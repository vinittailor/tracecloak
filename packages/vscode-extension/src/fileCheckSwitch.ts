import * as vscode from 'vscode';

const PENDING_KEY = 'scanFilesPending';

/**
 * On/off state of file checking, stored in the `tracecloak.scanFiles` setting.
 *
 * After an update, "Restart Extensions" runs the new code but VS Code does not know
 * the new setting until the window reloads, so writing it fails. The choice is then
 * kept in extension storage, used right away, and saved to the setting on a later start.
 */
export class FileCheckSwitch {
  private pending: boolean | undefined;
  private applied: boolean;

  constructor(
    private readonly storage: vscode.Memento,
    private readonly onChange: (on: boolean) => void
  ) {
    this.pending = storage.get<boolean>(PENDING_KEY);
    this.applied = this.isOn();
  }

  public isOn(): boolean {
    return (
      this.pending ??
      vscode.workspace.getConfiguration('tracecloak').get<boolean>('scanFiles', true)
    );
  }

  public async set(on: boolean): Promise<void> {
    const cfg = vscode.workspace.getConfiguration('tracecloak');
    // A project setting wins over the user setting, so change the one in effect.
    const target =
      cfg.inspect<boolean>('scanFiles')?.workspaceValue !== undefined
        ? vscode.ConfigurationTarget.Workspace
        : vscode.ConfigurationTarget.Global;
    try {
      await cfg.update('scanFiles', on, target);
      await this.setPending(undefined);
    } catch {
      await this.setPending(on);
    }
    this.apply();
  }

  /** Saves a choice that could not be written to settings earlier. */
  public async savePending(): Promise<void> {
    if (this.pending !== undefined) await this.set(this.pending);
  }

  /** The setting itself was edited, so it replaces any choice still waiting. */
  public async settingChanged(): Promise<void> {
    await this.setPending(undefined);
    this.apply();
  }

  private async setPending(value: boolean | undefined): Promise<void> {
    if (this.pending === value) return;
    this.pending = value;
    await this.storage.update(PENDING_KEY, value);
  }

  private apply(): void {
    const on = this.isOn();
    if (on === this.applied) return;
    this.applied = on;
    this.onChange(on);
  }
}
