<p align="center">
  <img src="brand/TraceCloak_logo.png" alt="TraceCloak" width="100%" />
</p>

# TraceCloak

> **IDE-native secret-redaction system that keeps API keys and secrets out of AI coding assistants' view during "vibe coding," with zero custody of real secret values and zero footprint in release builds.**

---

## Core Principles

1. **Zero custody:** Never store a real secret value anywhere except transiently in memory during a single redaction pass. No vault, no proprietary storage path.
2. **Zero production footprint:** Nothing in this project may change release-build behavior. Any code-level hook must compile out via build-mode gating the host language's compiler can prove removes it (e.g., Dart's `kDebugMode` tree-shaking, Node's `NODE_ENV !== 'production'` + bundler dead-code elimination).
3. **Local-first:** No network calls anywhere in the default build. Any local server binds to `127.0.0.1` only and requires a per-session auth token.
4. **Language-agnostic core:** The redaction/detection engine must not assume anything about the language producing the text it processes.

---

## Architecture (3 Tiers)

1. **Core Engine (`/packages/core-ts` & `/rules`):**
   - Pattern library (AWS, Stripe, GitHub, JWT, database connection strings, private key blocks).
   - Shannon entropy-based fallback.
   - Key-name heuristics (e.g. `api_key=`, `token:`).
   - Exact-match against known environment sources (`.env`, `local.properties`, `Info.plist`, `google-services.json`, etc.).
   - Two mask modes (partial preview, full shape-preserving mask) + source/provenance tagging.
   - Pure text in, redacted text + metadata out. No IDE or language dependency.

2. **IDE Adapters (`/packages/vscode-extension`, `/packages/jetbrains-plugin`):**
   - **VS Code:** DAP (Debug Adapter Protocol) interception via `OutputEvent` / `DebugAdapterTracker` redacting output before it reaches the Debug Console. Status bar toggle, inline diagnostics, right-click "Always treat as secret", Copy AI-Safe (`Ctrl+Alt+C`), Visual `.env` Cloak.
   - **JetBrains:** `ConsoleInputFilterProvider` interception for the Run/Debug console, status bar toggle, Copy AI-Safe (`Ctrl+Alt+C`), AI Guardrails sync, and all-language hardcoded secret inspection.
   - **Terminal CLI Wrapper (`tracecloak run`):** Provided by `@tracecloak/core` (`npx @tracecloak/core run -- <cmd>`) to mask `stdout`/`stderr` for any terminal command outside the Debug Console.
   - Zero code injected into the user's project for this tier.

3. **Power Packages (`/packages/node-sdk`, `/packages/flutter-sdk`):**
   - Optional, explicit code-level logging utilities (`SecureLog.print()`, `SecureLog.mask()`).
   - Gated out of production builds: `kDebugMode` in Dart, `NODE_ENV !== 'production'` + DCE in Node.

---

## Masking Modes

- **Partial** (default): `sk_live_EXAMPLEkey1239fQ2` → `sk_live_****9fQ2` — preserves prefix and suffix to disambiguate keys during debugging.
- **Full** (shape-preserving): `sk_live_EXAMPLEkey1239fQ2` → `aa_aaaa_aabaaaaaaa0000aa0` — letters and digits replaced by class placeholders, separators kept, zero real characters survive.
- **3-State Toggle:** `off → partial → full`.
- **Auto-Escalation:** Auto-escalates to **full** when screen sharing / recording software (Zoom, OBS, Loom) is detected running.

---

## Monorepo Structure

```text
/rules/                  — Canonical secret-pattern definitions (YAML/JSON)
/packages/
  core-ts/               — TypeScript detection & redaction engine (used by vscode-extension, node-sdk, console)
  vscode-extension/      — VS Code extension (Debug Console DAP tracker, diagnostics)
  node-sdk/              — npm package (SecureLog for Node)
  flutter-sdk/           — Dart/Flutter pub.dev package (reads /rules/)
  jetbrains-plugin/      — Kotlin/Gradle plugin (reads /rules/)
  console/               — Local dashboard (127.0.0.1) + MCP-compatible log API
```

---

## Setup & Development

### Prerequisites
- Node.js >= 20
- pnpm >= 9
- (For Flutter SDK) Dart / Flutter SDK
- (For JetBrains Plugin) Java 17+ / Gradle

### Workspaces Configuration
- JS/TS packages (`core-ts`, `vscode-extension`, `node-sdk`, `console`) use **pnpm workspaces**.
- `flutter-sdk` manages its own `pubspec.yaml`.
- `jetbrains-plugin` manages its own Gradle module.
- All packages consume `/rules/` as the single canonical source of truth for secret patterns.

---

## Roadmap

- [x] **Phase 1:** Core engine + VS Code adapter (DAP OutputEvent interception, partial/full masking, status bar)
- [x] **Phase 2:** Audit layer (Inline diagnostics, "Extract to .env" quick-fix, full-repo & git history scan)
- [x] **Phase 3:** Local console (127.0.0.1 dashboard, token-authenticated MCP-shaped read-only API)
- [x] **Phase 4:** AI-ignore-file auto-management (`.cursorignore`, `.aiexclude`, `.copilotignore`, Claude Code)
- [x] **Phase 5:** Power packages (Flutter `SecureLog`, Node `SecureLog`)
- [x] **Phase 6:** Hardening / CI (Pre-commit hook, GitHub Action scanner, screen-share auto-escalation)

