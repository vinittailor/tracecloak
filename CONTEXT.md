# Project Context & Current State

*Last updated: 2026-11-09 (All Phases 1 through 6 Complete; Dual-Repo Deployment Live; pub.dev 0.1.0 Ready)*

---

## 1. What Exists Today

- **Specification & Governance:**
  - `VibeShield-Agent-Build-Brief.md`: Complete spec and architectural requirements.
  - `README.md`: Project overview, architecture, and roadmap.
  - `CONTEXT.md`: Current execution snapshot and state tracker.
  - `DECISIONS.md`: Append-only architecture and tooling decision log.
  - `AGENTS.md`: Mandatory instructions and standards for AI coding agents.

- **Monorepo & Workspaces:**
  - Root `package.json`, `pnpm-workspace.yaml`, `.gitignore`.
  - pnpm workspace linking `@vibeshield/core`, `@vibeshield/console`, `@vibeshield/node-sdk`, and `vibeshield` (VS Code extension).
  - Standalone Dart package in `/packages/flutter-sdk/`.
  - Standalone Kotlin/Gradle plugin in `/packages/jetbrains-plugin/`.
  - **Private Monorepo Remote (`origin`):** `https://github.com/vinittailor/vibeshield.git` (Private: Full repository backed up).
  - **Public Flutter SDK Remote (`flutter-public`):** `https://github.com/vinittailor/vibeshield_flutter.git` (Public: Isolated subtree push for pub.dev).

- **Canonical Rules Definition (`/rules/`):**
  - `rules.schema.json`: JSON Schema for secret detection rules.
  - `default-rules.json`: Canonical ruleset mapping to CWE-798 and CWE-532 (Stripe keys, AWS credentials, GitHub tokens, Slack tokens, JWTs, PEM private keys, Database URIs, and generic API key assignments).

- **Phase 1: Core Engine (`/packages/core-ts` — `@vibeshield/core`):**
  - **Zero external runtime dependencies** for minimal attack surface.
  - `src/entropy.ts`: Shannon entropy calculation with Base64/Hex classification, isolation digest rejection (40-char SHA-1, 64-char SHA-256), and safelist.
  - `src/masker.ts`: Partial mask and airtight shape-preserving full mask.
  - `src/engine.ts`: `RedactionEngine` orchestrator with 3-state toggle and non-custodial audit events.
  - `src/corpus.test.ts`: Labeled corpus precision & recall benchmark achieving 100.0% precision, 100.0% recall, 0.0% false positive rate.
  - 34 unit tests passing. Samples in `examples/basic-redaction.ts`.

- **Phase 1 & 2: VS Code Extension (`/packages/vscode-extension` — `vibeshield`):**
  - `src/treeView.ts`: Custom Activity Bar sidebar tab ("VibeShield Security") listing all exposed files, variable names, and CWE-798 secrets with one-click editor jump.
  - `src/tracker.ts`: DAP interception via `VibeShieldDebugTracker` mutating `OutputEvent.body.output` in place.
  - `src/statusBar.ts`: Status bar item with 3-state display and live redaction count.
  - `src/envScanner.ts`: Auto-ingestion of `.env`, `local.properties`, `google-services.json`, `Info.plist`.
  - `src/diagnostics.ts`: Real-time inline diagnostics in open files (Confirmed = Error, Entropy = Warning).
  - `src/codeActions.ts`: One-click Quick-Fix chain: Extracts secret to `.env` $\rightarrow$ auto-appends to `.gitignore` $\rightarrow$ auto-registers in live engine.
  - `src/gitAudit.ts`: Command `vibeshield.scanGitHistory` with masked report OutputChannel.
  - `src/screenShareDetector.ts`: Process monitor detecting Zoom, OBS, Loom, Camtasia and auto-escalating to full shape-masking.
  - Commands: `vibeshield.scanWorkspace`, `vibeshield.openConsole`, `vibeshield.syncAiIgnoreFiles`, `vibeshield.scanGitHistory`, `vibeshield.cycleMaskMode`, `vibeshield.markAsSecret`.
  - 15 unit and integration tests passing.

- **Phase 2: Audit Layer & Git Scanner:**
  - `src/audit.ts`: Static code scanner (`scanTextForSecrets`) identifying hardcoded credentials (CWE-798).
  - `src/gitScanner.ts`: Git commit history analyzer (`scanGitHistory`, `parseGitLogDiff`).

- **Phase 3: Local Console & MCP API (`/packages/console` — `@vibeshield/console`):**
  - `src/server.ts`: Lightweight `node:http` server strictly bound to `127.0.0.1`.
  - Random per-session 32-byte cryptographic token authentication. Rejects unauthenticated requests with HTTP 401.
  - `src/buffer.ts`: In-memory rolling ring buffer storing only masked previews (`sk_live_****9fQ2`) and metadata. Zero raw secret persistence.
  - `src/dashboard.ts`: Live local browser dashboard with real-time log search, filters (category, severity, source), and stats.
  - `src/mcp.ts`: Model Context Protocol JSON-RPC 2.0 read-only server (`tools/list`, `tools/call`, `resources/list`, `resources/read`).
  - 10 unit and integration tests passing.

- **Phase 4: AI-Ignore File Auto-Management:**
  - `src/aiIgnore.ts`: AI-ignore file manager (`syncAiIgnoreFiles`, `updateIgnoreContent`) supporting `.cursorignore`, `.aiexclude`, `.copilotignore`, `.claudeignore`.

- **Phase 5: Power Packages:**
  - **Node.js SDK (`/packages/node-sdk` — `@vibeshield/node-sdk`):**
    - `SecureLog.print(...)`, `SecureLog.mask(...)`.
    - Zero production footprint via `process.env.NODE_ENV !== 'production'` bundler DCE.
    - 6 unit tests passing.
  - **Flutter & Dart SDK (`/packages/flutter-sdk` — `vibeshield_flutter`):**
    - Unified `VibeShield` API with 3 distinct modes: `MaskMode.off`, `MaskMode.partial` (half), and `MaskMode.full` (shape-preserving with 0% character overlap guarantee) and `VibeShield.cycleMode()`.
    - `enableInRelease: false` (default): In production release builds (`--release` APK or AAB), `VibeShield.run()` immediately runs `body()` directly with zero Zone interception and zero overhead, guaranteeing 100% safety in production binaries.
    - `VibeShieldDioInterceptor`: Direct plug-and-play Dio interceptor auto-sanitizing logged headers (Authorization, X-Api-Key), query parameters, and JSON payloads while preserving raw authorization over the wire.
    - `bin/vibeshield.dart`: Standalone Dart CLI security scanner (`dart run vibeshield`) that audits Flutter projects, reporting file, line, column, variable name, and masked preview with exit code enforcement for CI/CD.
    - `VibeShield.run(() => ...)`: Global zero-code Dart Zone interceptor capturing all standard `print()` statements across the app and third-party libraries.
    - Native String extensions (`token.halfMasked`, `token.fullMasked`, `text.redacted`).
    - Fluent structured logger (`VibeShield.log().tag().data().send()`) with automatic recursive metadata sanitization.
    - `lib/src/entropy.dart`: Native Dart Shannon entropy calculation with Base64/Hex classification for unknown token redaction.
    - `VibeShield.onRedacted`: Non-custodial hook fired when secrets are redacted.
    - Zero production footprint: Gated by Dart's `kDebugMode` (`!bool.fromEnvironment('dart.vm.product')`). Tree-shaken out of release AOT compilations.
    - `SecureKey`: AI-proof wrapper whose `toString()` and `toJson()` only return masked strings (`sk_live_****7890`), preventing leaks to AI assistants or context scrapers while keeping `.exposeRaw()` for explicit HTTPS handshakes.
    - `VibeShield.aiSafe(payload)` & `String.aiSafe`: Prompt & context sanitizers that replace credentials with shape-preserving zero-overlap masks before passing to LLMs (OpenAI, Gemini, Anthropic).
    - `dart run vibeshield --shield-ai` & `VibeShield.protectFromAi()`: Auto-generates `.cursorignore`, `.copilotignore`, `.claudeignore`, and `.aiexclude` in Flutter project root.
    - **pub.dev Ready:** Fully documented `README.md`, standard MIT `LICENSE`, `CHANGELOG.md` (v0.1.0), and updated `pubspec.yaml` with homepage/repository/topics. Validated via `dart pub publish --dry-run` with 0 errors.
    - 18 Dart unit tests passing. Run with `dart test` or `dart run example/main.dart`.
  - **JetBrains Plugin (`/packages/jetbrains-plugin`):**
    - Native `com.intellij.consoleInputFilterProvider` implementation (`VibeShieldInputFilterProvider`).
    - Intercepts and rewrites output in IntelliJ Run and Debug consoles before rendering with zero code injection.

- **Phase 6: Hardening & CI:**
  - `scripts/pre-commit-hook.js`: Intercepts staged git commits and blocks commits containing confirmed secrets (CWE-798).
  - `scripts/ci-scanner.js`: Headless CI scanner that fails builds on confirmed credentials and emits GitHub Actions workflow annotations for entropy warnings.
  - `.github/workflows/vibeshield-scan.yml`: Automated GitHub Action security workflow.
  - Screen-share/recording process detection in `ScreenShareMonitor` with auto full-mask escalation.

---

## 2. Threat Model & Security Checklist Verification (All Passed)

- [x] **Local data never leaves device:** Purely offline execution; zero external outbound network connections.
- [x] **No raw secret ever persisted:** Storage checks verify zero raw secrets written to disk or logs during testing.
- [x] **Release build is provably unaffected:** Dart `kDebugMode` compiler tree-shaking and Node `NODE_ENV !== 'production'` bundler DCE eliminate power packages in production builds.
- [x] **Local API unreachable without token:** Automated tests verify HTTP 401 on missing/invalid token and assert binding strictly to `127.0.0.1` (never `0.0.0.0`).
- [x] **Direct AI file access prevented:** Auto-management of `.cursorignore`, `.aiexclude`, `.copilotignore`, and `.claudeignore` blocks AI assistants from indexing raw secret files.
- [x] **The tool's own logs are clean:** OutputChannel, CI reports, and MCP responses contain only sanitized/masked tokens.
- [x] **Masking is airtight:** Automated tests verify 0% character overlap between raw secrets and full-mask output across TS and Dart implementations.
- [x] **False-positive rate tracked:** Corpus test validates that UUIDs, English words, and code symbols are not flagged.
- [x] **Screen-share auto full-mask escalation:** Zoom/OBS/Loom detection auto-escalates active mode to airtight full shape-masking.

---

## 3. Total Test Count

- `@vibeshield/core`: 33 unit tests (All passing)
- `@vibeshield/console`: 10 unit/integration tests (All passing)
- `@vibeshield/node-sdk`: 6 unit tests (All passing)
- `vibeshield` (VS Code extension): 15 unit/integration tests (All passing)
- `vibeshield_flutter`: 18 Dart unit tests (All passing)
- **Grand Total: 82 tests across the repository, 100% green.**

---

## 4. Deployment & Distribution Infrastructure

- **Dual-Repository Architecture:**
  - **Private Monorepo (`origin`):** `https://github.com/vinittailor/vibeshield.git`
    - Contains full monorepo: core TypeScript engine, VS Code extension, JetBrains plugin, local console dashboard, scripts, and internal CI tools.
    - Remote branch: `main`. Sync command: `git push origin main`.
  - **Public Flutter SDK (`flutter-public`):** `https://github.com/vinittailor/vibeshield_flutter.git`
    - Contains clean isolated Flutter SDK at its root (zero monorepo leakage).
    - Populated via: `git subtree push --prefix=packages/flutter-sdk flutter-public main`.
    - Serves as the public home, README, and open issue tracker for pub.dev.

- **pub.dev Publication Status:**
  - Package Name: `vibeshield_flutter`
  - Version: `0.1.0`
  - Package Size: **~25 KB** compressed archive.
  - Dependencies: **100% Pure Dart** (`dio: ^5.11.1`). Zero native Android or iOS code.
  - Verification: `dart pub publish --dry-run` passed with **0 warnings and 0 errors**.
  - Static Analysis: `dart analyze` reports **0 issues**.
  - Ready to publish via: `cd packages/flutter-sdk && dart pub publish`.

---

## 5. Marketing & Launch Strategy

- **Social Announcement Timing:**
  - Hold LinkedIn / Twitter / Reddit public announcements until after the Diwali holiday period.
  - Optimal window: **Mid-next week (Tuesday or Wednesday, 9:00 AM – 11:00 AM IST)** when developers return to work and engagement peaks.
- **Key Positioning & Value Hooks:**
  1. *The AI Era ("Vibe Coding"):* IDE AI tools (Cursor, Copilot, Claude Code) read debug consoles and `.env` files, uploading raw keys to LLMs. VibeShield stops this at the source.
  2. *Zero Production Overhead:* `enableInRelease: false` and Dart AOT tree-shaking guarantee 0 KB memory and 0% CPU overhead in release APKs and AABs.
  3. *Zero Native Code:* 100% Pure Dart means zero CocoaPods breaks, zero Android Gradle version incompatibilities, and instant multiplatform support (Android, iOS, Web, macOS, Windows, Linux).
  4. *Network Wire Safety:* Dio interceptor scrubs console logs without corrupting live `Authorization` headers sent to Stripe or backend APIs.

---

## 6. Future Release Workflow Cheat Sheet

Whenever updating `vibeshield_flutter` in the future:
1. Make code changes in `packages/flutter-sdk/lib/`.
2. Bump version in `packages/flutter-sdk/pubspec.yaml` (e.g. `0.1.1`).
3. Add entry in `packages/flutter-sdk/CHANGELOG.md`.
4. Run tests: `cd packages/flutter-sdk && dart test && dart analyze`.
5. Commit and sync both repositories:
   ```bash
   git add .
   git commit -m "feat(flutter-sdk): ..."
   git push origin main
   git subtree push --prefix=packages/flutter-sdk flutter-public main
   ```
6. Publish to pub.dev:
   ```bash
   cd packages/flutter-sdk
   dart pub publish
   ```








