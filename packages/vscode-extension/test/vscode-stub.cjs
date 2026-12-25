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

const stub = { Position, Range, CodeAction, CodeActionKind };

const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  if (request === 'vscode') return 'vscode';
  return resolve.call(this, request, ...rest);
};
require.cache.vscode = { id: 'vscode', filename: 'vscode', loaded: true, exports: stub };
