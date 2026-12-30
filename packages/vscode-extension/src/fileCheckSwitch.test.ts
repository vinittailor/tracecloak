import { test, describe } from 'node:test';
import assert from 'node:assert';
import * as vscode from 'vscode';
import { FileCheckSwitch } from './fileCheckSwitch.js';
import { TraceCloakDiagnosticsManager } from './diagnostics.js';
import { TraceCloakAuditTreeProvider } from './treeView.js';

const uri: any = { scheme: 'file', fsPath: 'src/pay.ts' };
const code = 'const key = "sk_live_EXAMPLE89012345678901234";';

function setup() {
  const tree = new TraceCloakAuditTreeProvider();
  const manager = new TraceCloakDiagnosticsManager((u, d) => tree.updateFileFindings(u, d));
  const collection: any = manager.getCollection();
  return { tree, manager, collection };
}

describe('File checking switch', () => {
  test('is on by default', () => {
    const { manager, collection } = setup();
    assert.strictEqual(manager.updateDiagnosticsFromText(uri, code, uri.fsPath), 1);
    assert.strictEqual(collection.size, 1);
  });

  test('turning it off removes the warnings already shown', () => {
    const { tree, manager, collection } = setup();
    manager.updateDiagnosticsFromText(uri, code, uri.fsPath);
    manager.setEnabled(false);
    tree.setEnabled(false);
    assert.strictEqual(collection.size, 0);
    assert.strictEqual(tree.getAllFindings().length, 0);
  });

  test('a scan that finishes after switching off adds nothing', () => {
    const { tree, manager, collection } = setup();
    manager.setEnabled(false);
    tree.setEnabled(false);
    assert.strictEqual(manager.updateDiagnosticsFromText(uri, code, uri.fsPath), 0);
    assert.strictEqual(collection.size, 0);
    assert.strictEqual(tree.getAllFindings().length, 0);
  });

  test('warnings come back after switching on again', () => {
    const { manager, collection } = setup();
    manager.setEnabled(false);
    manager.setEnabled(true);
    assert.strictEqual(manager.updateDiagnosticsFromText(uri, code, uri.fsPath), 1);
    assert.strictEqual(collection.size, 1);
  });

  test('the sidebar says checking is off instead of "clean"', async () => {
    const { tree } = setup();
    tree.setEnabled(false);
    const [item] = await tree.getChildren();
    assert.strictEqual(item.label, 'File checking is off. Click to turn it on.');
    assert.strictEqual(item.command?.command, 'tracecloak.turnOnFileCheck');
    tree.setEnabled(true);
    const [clean] = await tree.getChildren();
    assert.match(clean.label, /No exposed secrets/);
  });
});

describe('File checking switch when the setting is not registered yet', () => {
  function fakeEditor(registered: boolean) {
    const state = { registered, value: undefined as boolean | undefined };
    (vscode.workspace as any).getConfiguration = () => ({
      get: (_k: string, fallback: boolean) => state.value ?? fallback,
      inspect: () => ({}),
      update: async (_k: string, v: boolean) => {
        if (!state.registered) throw new Error('not a registered configuration');
        state.value = v;
      },
    });
    const saved = new Map<string, any>();
    const storage: any = {
      get: (k: string) => saved.get(k),
      update: async (k: string, v: any) => void saved.set(k, v),
    };
    return { state, storage };
  }

  test('still turns off and on', async () => {
    const { storage } = fakeEditor(false);
    const changes: boolean[] = [];
    const sw = new FileCheckSwitch(storage, (on) => changes.push(on));
    await sw.set(false);
    assert.strictEqual(sw.isOn(), false);
    await sw.set(true);
    assert.strictEqual(sw.isOn(), true);
    assert.deepStrictEqual(changes, [false, true]);
  });

  test('keeps the choice and saves it to the setting after a reload', async () => {
    const { state, storage } = fakeEditor(false);
    await new FileCheckSwitch(storage, () => {}).set(false);
    state.registered = true;
    const afterReload = new FileCheckSwitch(storage, () => {});
    assert.strictEqual(afterReload.isOn(), false);
    await afterReload.savePending();
    assert.strictEqual(state.value, false);
    // The setting is in charge again.
    state.value = true;
    assert.strictEqual(afterReload.isOn(), true);
  });

  test('editing the setting replaces a waiting choice', async () => {
    const { state, storage } = fakeEditor(false);
    const sw = new FileCheckSwitch(storage, () => {});
    await sw.set(false);
    state.value = true;
    await sw.settingChanged();
    assert.strictEqual(sw.isOn(), true);
  });
});
