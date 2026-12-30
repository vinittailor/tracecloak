// Test-only stand-in for the `vscode` module, which exists only inside VS Code.
// Loaded with `node --require` before the unit tests; never shipped (.vscodeignore).
const Module = require('node:module');

class Position {
  constructor(line, character) { this.line = line; this.character = character; }
}
class Range {
  constructor(start, end) { this.start = start; this.end = end; }
}
class CodeAction {
  constructor(title, kind) { this.title = title; this.kind = kind; }
}
const CodeActionKind = { QuickFix: 'quickfix' };

class Diagnostic {
  constructor(range, message, severity) { this.range = range; this.message = message; this.severity = severity; }
}
const DiagnosticSeverity = { Error: 0, Warning: 1 };
const languages = {
  createDiagnosticCollection() {
    const map = new Map();
    return {
      get size() { return map.size; },
      set: (uri, diags) => map.set(uri.fsPath, diags),
      get: (uri) => map.get(uri.fsPath),
      delete: (uri) => map.delete(uri.fsPath),
      clear: () => map.clear(),
      dispose() {},
    };
  },
};
class TreeItem {
  constructor(label, collapsibleState) { this.label = label; this.collapsibleState = collapsibleState; }
}
const TreeItemCollapsibleState = { None: 0, Collapsed: 1, Expanded: 2 };
class ThemeColor { constructor(id) { this.id = id; } }
class ThemeIcon { constructor(id, color) { this.id = id; this.color = color; } }
class EventEmitter { event() {} fire() {} }
const ConfigurationTarget = { Global: 1, Workspace: 2 };
const workspace = { asRelativePath: (p) => p };

const stub = {
  Position, Range, CodeAction, CodeActionKind, Diagnostic, DiagnosticSeverity, languages,
  TreeItem, TreeItemCollapsibleState, ThemeColor, ThemeIcon, EventEmitter, workspace, ConfigurationTarget,
};

const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  if (request === 'vscode') return 'vscode';
  return resolve.call(this, request, ...rest);
};
require.cache.vscode = { id: 'vscode', filename: 'vscode', loaded: true, exports: stub };
