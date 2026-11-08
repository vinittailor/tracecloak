import { test, describe } from 'node:test';
import assert from 'node:assert';
import { RedactionEngine } from '@vibeshield/core';
import {
  checkScreenShareRunning,
  ScreenShareMonitor,
} from './screenShareDetector.js';

describe('Screen Share Auto-Escalation Tests', () => {
  describe('checkScreenShareRunning', () => {
    test('identifies Zoom process', () => {
      const procs = ['chrome.exe', 'code.exe', 'zoom.exe', 'explorer.exe'];
      const res = checkScreenShareRunning(procs);
      assert.strictEqual(res.isRunning, true);
      assert.strictEqual(res.appName, 'Zoom');
    });

    test('identifies OBS Studio process', () => {
      const procs = ['obs64.exe', 'code.exe'];
      const res = checkScreenShareRunning(procs);
      assert.strictEqual(res.isRunning, true);
      assert.strictEqual(res.appName, 'OBS Studio');
    });

    test('identifies Loom process', () => {
      const procs = ['loom', 'bash'];
      const res = checkScreenShareRunning(procs);
      assert.strictEqual(res.isRunning, true);
      assert.strictEqual(res.appName, 'Loom');
    });

    test('returns false when no screen sharing software is active', () => {
      const procs = ['node.exe', 'code.exe', 'git.exe', 'bash'];
      const res = checkScreenShareRunning(procs);
      assert.strictEqual(res.isRunning, false);
    });
  });

  describe('ScreenShareMonitor Auto-Escalation Lifecycle', () => {
    test('auto-escalates engine to full mode when recording is detected and restores mode when ended', async () => {
      const engine = new RedactionEngine({ defaultMode: 'partial' });
      const mockStatusBar: any = {
        update: () => {},
      };

      let escalatedApp = '';
      let restoredMode = '';

      const monitor = new ScreenShareMonitor(engine, mockStatusBar, {
        onEscalate: (app) => (escalatedApp = app),
        onDeescalate: (mode) => (restoredMode = mode),
      });

      assert.strictEqual(engine.getMode(), 'partial');

      // 1. Zoom is launched
      await monitor.check(async () => ['code.exe', 'zoom.exe']);
      assert.strictEqual(engine.getMode(), 'full', 'Mode must escalate to full when Zoom starts');
      assert.strictEqual(monitor.isEscalated(), true);
      assert.strictEqual(escalatedApp, 'Zoom');

      // 2. Zoom is still running
      await monitor.check(async () => ['code.exe', 'zoom.exe']);
      assert.strictEqual(engine.getMode(), 'full');

      // 3. Zoom terminates
      await monitor.check(async () => ['code.exe']);
      assert.strictEqual(engine.getMode(), 'partial', 'Mode must restore to original partial mode');
      assert.strictEqual(monitor.isEscalated(), false);
      assert.strictEqual(restoredMode, 'partial');
    });
  });
});

