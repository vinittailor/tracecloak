import { exec } from 'node:child_process';
import { RedactionEngine, MaskMode } from '@tracecloak/core';
import { TraceCloakStatusBar } from './statusBar.js';

export const SCREEN_SHARE_PROCESSES: Record<string, string> = {
  'zoom.exe': 'Zoom',
  'zoom': 'Zoom',
  'cpthost.exe': 'Zoom',
  'obs64.exe': 'OBS Studio',
  'obs32.exe': 'OBS Studio',
  'obs.exe': 'OBS Studio',
  'obs': 'OBS Studio',
  'obs-studio': 'OBS Studio',
  'loom.exe': 'Loom',
  'loom': 'Loom',
  'camtasia.exe': 'Camtasia',
  'camtasia': 'Camtasia',
};

export function checkScreenShareRunning(processList: string[]): { isRunning: boolean; appName?: string } {
  for (const proc of processList) {
    const lower = proc.toLowerCase().trim();
    if (SCREEN_SHARE_PROCESSES[lower]) {
      return { isRunning: true, appName: SCREEN_SHARE_PROCESSES[lower] };
    }
  }
  return { isRunning: false };
}

export function fetchSystemProcesses(): Promise<string[]> {
  return new Promise((resolve) => {
    const isWindows = process.platform === 'win32';
    const cmd = isWindows ? 'tasklist /fo csv /nh' : 'ps -e -o comm=';

    exec(cmd, { timeout: 3000 }, (err, stdout) => {
      if (err || !stdout) {
        return resolve([]);
      }

      const processes: string[] = [];
      if (isWindows) {
        const lines = stdout.split(/\r?\n/);
        for (const line of lines) {
          const match = /^"([^"]+)"/.exec(line.trim());
          if (match && match[1]) {
            processes.push(match[1]);
          }
        }
      } else {
        const lines = stdout.split(/\r?\n/);
        for (const line of lines) {
          const name = line.trim().split('/').pop();
          if (name) processes.push(name);
        }
      }

      resolve(processes);
    });
  });
}

export class ScreenShareMonitor {
  private timer: NodeJS.Timeout | null = null;
  private isCurrentlyEscalated = false;
  private savedManualMode: MaskMode = 'partial';
  private onEscalateCallback?: (appName: string) => void;
  private onDeescalateCallback?: (restoredMode: MaskMode) => void;

  constructor(
    private engine: RedactionEngine,
    private statusBar: TraceCloakStatusBar,
    options: {
      onEscalate?: (appName: string) => void;
      onDeescalate?: (restoredMode: MaskMode) => void;
    } = {}
  ) {
    this.onEscalateCallback = options.onEscalate;
    this.onDeescalateCallback = options.onDeescalate;
  }

  public start(pollIntervalMs = 5000): void {
    this.check();
    this.timer = setInterval(() => this.check(), pollIntervalMs);
  }

  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  public async check(processListFetcher: () => Promise<string[]> = fetchSystemProcesses): Promise<void> {
    const processes = await processListFetcher();
    const { isRunning, appName } = checkScreenShareRunning(processes);

    if (isRunning && !this.isCurrentlyEscalated) {
      // Auto-escalate to full mask
      this.savedManualMode = this.engine.getMode();
      this.engine.setMode('full');
      this.isCurrentlyEscalated = true;
      this.statusBar.update('full');

      if (this.onEscalateCallback && appName) {
        this.onEscalateCallback(appName);
      }
    } else if (!isRunning && this.isCurrentlyEscalated) {
      // De-escalate back to user manual mode
      this.engine.setMode(this.savedManualMode);
      this.isCurrentlyEscalated = false;
      this.statusBar.update(this.savedManualMode);

      if (this.onDeescalateCallback) {
        this.onDeescalateCallback(this.savedManualMode);
      }
    }
  }

  public isEscalated(): boolean {
    return this.isCurrentlyEscalated;
  }
}

