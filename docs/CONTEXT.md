# Project Context & Current State

*Last updated: 2026-11-22 (Project renamed VibeShield → TraceCloak; `tracecloak` 0.1.0 published to pub.dev; old `vibeshield_flutter` to be discontinued)*

---

## 1. What Exists Today

- **Specification & Governance:**
  - `docs/TraceCloak-Agent-Build-Brief.md`: Complete spec and architectural requirements.
  - `README.md`: Project overview, architecture, and roadmap.
  - `docs/CONTEXT.md`: Current execution snapshot and state tracker.
  - `docs/DECISIONS.md`: Append-only architecture and tooling decision log.
  - `AGENTS.md`: Mandatory instructions and standards for AI coding agents.

- **Repository layout (since 2026-12-03):** `docs/` (CONTEXT, DECISIONS, Build Brief), `packages/` (all publishable packages), `rules/`, `scripts/` (pre-commit hook, CI scanner), `examples/` (demo files with fake secrets for trying the extensions; skipped by the hook and CI scanner; formerly `test-workspace/`), `brand/` (logos, `social/` images). Marketing lives outside this repo since 2026-12-04, at `C:\Vicky\Projects\marketing\` (not in any git repo): `.skills/` (shared third-party writing/SEO skill repos), `projects/tracecloak/blog/` and `projects/tracecloak/video/` (Remotion promo project).

- **Monorepo & Workspaces:**
  - Root `package.json`, `pnpm-workspace.yaml`, `.gitignore`.
  - pnpm workspace linking `@tracecloak/core`, `@tracecloak/console`, `@tracecloak/node-sdk`, and `tracecloak` (VS Code extension).
  - Standalone Dart package in `/packages/flutter-sdk/`.
  - Standalone Kotlin/Gradle plugin in `/packages/jetbrains-plugin/`.
  - **Monorepo Remote (`origin`):** `https://github.com/vinittailor/tracecloak.git` (public since 2026-12-24).
  - **Public Flutter SDK Remote (`flutter-public`):** `https://github.com/vinittailor/tracecloak_flutter.git` (Public: Isolated subtree push for pub.dev).

- **Canonical Rules Definition (`/rules/`):**
  - `rules.schema.json`: JSON Schema for secret detection rules.
  - **Change rules only here**, then run `pnpm gen:rules`. It writes `rules.generated.ts`, `rules.generated.dart`, `RulesGenerated.kt` and the test vector copies. `pnpm test:rules` (also in CI) fails on drift.
  - `test-vectors.json`: labelled examples run by the TypeScript, Dart and Kotlin suites (100% precision and recall required).
  - `default-rules.json`: Canonical ruleset mapping to CWE-798 and CWE-532 (Stripe keys, AWS credentials, GitHub tokens, Slack tokens, JWTs, PEM private keys, Database URIs, and generic API key assignments).

- **Phase 1: Core Engine (`/packages/core-ts` — `@tracecloak/core`):**
  - **Zero external runtime dependencies** for minimal attack surface.
  - `src/entropy.ts`: Shannon entropy calculation with Base64/Hex classification, isolation digest rejection (40-char SHA-1, 64-char SHA-256), and safelist.
  - `src/masker.ts`: Partial mask and airtight shape-preserving full mask.
  - `src/engine.ts`: `RedactionEngine` orchestrator with 3-state toggle, custom `sensitiveKeys`, and non-custodial audit events.
  - `src/rules.ts`: Canonical ruleset + Google/Anthropic/OpenAI keys + `logOnly` heuristics (`pass`, `otp`, `pin`, `cvv`, `Bearer`, query params) excluded from static code audits.
  - `src/cli.ts`: Terminal CLI wrapper (`tracecloak run [--mode=partial|full|off] [--keys=...] -- <cmd>`) with line-buffered stream redaction and transient `.env*`/`local.properties` loading.
  - `src/vectors.test.ts`: Runs `rules/test-vectors.json`; every secret must be masked and nothing else.
  - 45 unit and CLI integration tests passing. Samples in `examples/basic-redaction.ts`.

- **Phase 1 & 2: VS Code Extension (`/packages/vscode-extension` — `tracecloak` `0.1.5`):**
  - `src/treeView.ts`: Custom Activity Bar sidebar tab ("TraceCloak Security") listing all exposed files, variable names, and CWE-798 secrets with one-click editor jump.
  - `src/tracker.ts`: DAP interception via `TraceCloakDebugTracker` mutating `OutputEvent.body.output` in place.
  - `src/aiCopy.ts`: `tracecloak.copyAiSafe` (`Ctrl+Alt+C` / `Cmd+Alt+C`) copies selected code/logs with airtight full shape-masking for safe AI chat pastes.
  - `src/envCloak.ts`: `tracecloak.toggleEnvCloak` visually masks secret values in `.env*` and `local.properties` files during screen-sharing.
  - `src/statusBar.ts`: Status bar item with 3-state display and live redaction count.
  - `src/envScanner.ts`: Auto-ingestion of `.env`, `local.properties`, `google-services.json`, `Info.plist`.
  - `src/diagnostics.ts`: Real-time inline diagnostics in open files (Confirmed = Error, Entropy = Warning) across all major languages.
  - `src/codeActions.ts`: One-click Quick-Fix chain: Extracts secret to `.env` $\rightarrow$ auto-appends to `.gitignore` $\rightarrow$ auto-registers in live engine.
  - `src/gitAudit.ts`: Command `tracecloak.scanGitHistory` with masked report OutputChannel.
  - `src/screenShareDetector.ts`: Process monitor detecting Zoom, OBS, Loom, Camtasia and auto-escalating to full shape-masking.
  - Commands: `tracecloak.scanWorkspace`, `tracecloak.openConsole`, `tracecloak.syncAiIgnoreFiles`, `tracecloak.scanGitHistory`, `tracecloak.cycleMaskMode`, `tracecloak.markAsSecret`, `tracecloak.copyAiSafe`, `tracecloak.toggleEnvCloak`.
  - Bundled via `esbuild` (`dist/bundle.js`) and packaged as `tracecloak-0.1.5.vsix` (52 KB).
  - File checking switch (0.1.5): `tracecloak.scanFiles` setting, eye button in the sidebar and a Quick Fix (`src/fileCheckSwitch.ts`). Debug Console masking keeps working when it is off.
  - 18 unit and integration tests passing.

- **Phase 2: Audit Layer & Git Scanner:**
  - `src/audit.ts`: Static code scanner (`scanTextForSecrets`) identifying hardcoded credentials (CWE-798).
  - `src/gitScanner.ts`: Git commit history analyzer (`scanGitHistory`, `parseGitLogDiff`).

- **Phase 3: Local Console & MCP API (`/packages/console` — `@tracecloak/console`):**
  - `src/server.ts`: Lightweight `node:http` server strictly bound to `127.0.0.1`.
  - Random per-session 32-byte cryptographic token authentication. Rejects unauthenticated requests with HTTP 401.
  - `src/buffer.ts`: In-memory rolling ring buffer storing only masked previews (`sk_live_****9fQ2`) and metadata. Zero raw secret persistence.
  - `src/dashboard.ts`: Live local browser dashboard with real-time log search, filters (category, severity, source), and stats.
  - `src/mcp.ts`: Model Context Protocol JSON-RPC 2.0 read-only server (`tools/list`, `tools/call`, `resources/list`, `resources/read`).
  - 10 unit and integration tests passing.

- **Phase 4: AI-Ignore File Auto-Management:**
  - `src/aiIgnore.ts`: AI-ignore file manager (`syncAiIgnoreFiles`, `updateIgnoreContent`, `mergeClaudeSettingsContent`) supporting `.cursorignore`, `.aiignore`, `.aiexclude`, `.codeiumignore`, `.copilotignore`, `.claudeignore`, and `.claude/settings.json` (`Read`/`Edit`/`Write` `permissions.deny` rules, without blocking terminal commands).

- **Phase 5: Power Packages:**
  - **Node.js SDK (`/packages/node-sdk` — `@tracecloak/node-sdk`):**
    - `SecureLog.print(...)`, `SecureLog.mask(...)`.
    - Zero production footprint via `process.env.NODE_ENV !== 'production'` bundler DCE.
    - 6 unit tests passing.
  - **Flutter & Dart SDK (`/packages/flutter-sdk` — `tracecloak`):**
    - Unified `TraceCloak` API with 3 distinct modes: `MaskMode.off`, `MaskMode.partial` (half), and `MaskMode.full` (shape-preserving with 0% character overlap guarantee) and `TraceCloak.cycleMode()`.
    - `enableInRelease: false` (default): in release builds `TraceCloak.run()` runs `body()` directly with no Zone and structured logs are silent. `mode`/`exactSecrets`/`onRedactionEvent` are still applied so explicit `redact()`/`aiSafe()` keep masking in production.
    - `TraceCloakDioInterceptor`: logs a sanitised copy (credential headers always masked by name, query params, bodies, `FormData` fields, and raw JSON string payloads) once, honouring `overrideMode`, `enableInRelease`, and custom `sensitiveKeys` (plus global `TraceCloak.addSensitiveKeys`); the real request is untouched. Built-in key matching covers `pass`/`otp`/`pin`/`cvv`/`cvc` boundary and camelCase variants (`user_pass`, `otp_code`, `userOtp`, `cardCvv`, etc.).
    - `bin/tracecloak.dart`: Standalone Dart CLI security scanner (`dart run tracecloak`) that audits Flutter projects, reporting file, line, column, variable name, and masked preview with exit code enforcement for CI/CD.
    - `TraceCloak.run(() => ...)`: Zone interceptor for every `print()` executed inside the zone (incl. async/timers). Not covered: `stdout.write`, `dart:developer` `log()`, other isolates, errors before `run()`. Uncaught errors are passed on as `RedactedError` (redacted text + `original`). `install()` only stores config.
    - Native String extensions (`token.halfMasked`, `token.fullMasked`, `text.redacted`).
    - Fluent structured logger (`TraceCloak.log().tag().data().send()`) with automatic recursive metadata sanitization.
    - `lib/src/entropy.dart`: Native Dart Shannon entropy calculation with Base64/Hex classification for unknown token redaction.
    - `TraceCloak.onRedacted`: Non-custodial hook fired when secrets are redacted.
    - Release gating: `kDebugMode` (`!bool.fromEnvironment('dart.vm.product')`); release behaviour verified by AOT-compiling a fixture in `test/release_mode_test.dart`.
    - Redaction core: exact matches, rules and entropy are located on the original text, overlapping spans merged and masked once. Key-aware `sanitize()` (sensitive names always masked, objects redacted via `toString()`, cycle/depth guarded). Heuristic rules (keyword assignment, URL creds, query params, Bearer) are log-only (`confidence: heuristic`); the CLI reports only confirmed provider rules.
    - `SecureKey`: AI-proof wrapper whose `toString()` and `toJson()` only return masked strings (`sk_live_****7890`), preventing leaks to AI assistants or context scrapers while keeping `.exposeRaw()` for explicit HTTPS handshakes.
    - `TraceCloak.aiSafe(payload)` & `String.aiSafe`: Prompt & context sanitizers that replace credentials with shape-preserving zero-overlap masks before passing to LLMs (OpenAI, Gemini, Anthropic).
    - `dart run tracecloak --shield-ai` & `TraceCloak.protectFromAi()`: creates or refreshes a managed block in `.aiignore`, `.aiexclude`, `.cursorignore`, `.copilotignore`, `.claudeignore`, and merges `permissions.deny` rules into `.claude/settings.json` for Claude Code.
    - `AUDIT.md`: 2026-11-21 security audit (findings, repro, status, test names).
    - **pub.dev:** `README.md` (every snippet mirrored in `test/readme_examples_test.dart`), MIT `LICENSE`, `CHANGELOG.md` (single 0.1.0 initial-release entry; package never published before), and updated `pubspec.yaml` with homepage/repository/topics. Validated 2026-11-21: `dart pub publish --dry-run` 0 warnings (clean copy), `package:lints/recommended` 0 issues, `dart format` clean, JS + WASM builds. pana cannot run on Windows (sandbox rejects `:` in paths).
    - 66 Dart unit/integration tests passing (incl. CLI process tests and an AOT release-mode test). Run with `dart test` or `dart run example/main.dart`.
  - **JetBrains Plugin (`/packages/jetbrains-plugin` — `0.1.5`):**
    - `TraceCloakInputFilterProvider`: Live Run & Debug console redaction using `RedactionEngine` (expanded provider rules, `pass`/`otp`/`pin`/`cvv`, custom `sensitiveKeys`, entropy fallback, and `.env*`/`local.properties` exact-match ingestion).
    - `TraceCloakStatusBarWidgetFactory`: Status bar widget (`TraceCloak: Off / Partial / Full`, click to cycle).
    - `CopyAiSafeAction` (`Ctrl+Alt+C`): Copies selected code/logs redacted for AI chat.
    - `SyncAiGuardrailsAction` & `TraceCloakStartupActivity`: Auto-maintains `.aiignore`, `.aiexclude`, `.cursorignore`, `.codeiumignore`, `.copilotignore`, `.claudeignore`, and `.claude/settings.json` (`Read`/`Edit`/`Write` `permissions.deny`).
    - `TraceCloakInspection`: All-language editor inspection flagging hardcoded secrets (`CWE-798`), skipping lockfiles and `tracecloak-ignore` comments.
    - Compatible with `since-build="233"` and unlimited `until-build` (supports JetBrains 262+); Kotlin unit tests passing; packaged as `build/distributions/tracecloak-jetbrains-0.1.5.zip`.

- **Phase 6: Hardening & CI:**
  - `scripts/pre-commit-hook.js`: Intercepts staged git commits and blocks commits containing confirmed secrets (CWE-798).
  - `scripts/ci-scanner.js`: Headless CI scanner that fails builds on confirmed credentials and emits GitHub Actions workflow annotations for entropy warnings.
  - `.github/workflows/tracecloak-scan.yml`: Automated GitHub Action security workflow.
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

- `@tracecloak/core`: 34 unit tests (All passing)
- `@tracecloak/console`: 10 unit/integration tests (All passing)
- `@tracecloak/node-sdk`: 6 unit tests (All passing)
- `tracecloak` (VS Code extension): 15 unit/integration tests (All passing)
- `tracecloak` (Dart/Flutter package): 66 Dart unit/integration tests (All passing)
- **Grand Total: 131 tests across the repository, 100% green** (verified 2026-11-22 after the rename). The JetBrains plugin has no tests and was not compiled (no Java on the dev machine).

---

## 4. Deployment & Distribution Infrastructure

- **Dual-Repository Architecture:**
  - **Monorepo (`origin`, public since 2026-12-24):** `https://github.com/vinittailor/tracecloak.git`
    - Contains full monorepo: core TypeScript engine, VS Code extension, JetBrains plugin, local console dashboard, scripts, and internal CI tools.
    - Remote branch: `main`. Sync command: `git push origin main`.
  - **Public Flutter SDK (`flutter-public`):** `https://github.com/vinittailor/tracecloak_flutter.git`
    - Contains clean isolated Flutter SDK at its root (zero monorepo leakage).
    - Populated via: `git subtree push --prefix=packages/flutter-sdk flutter-public main`.
    - Serves as the public home, README, and open issue tracker for pub.dev.

- **Rename (2026-11-22):** GitHub repos renamed `vinittailor/vibeshield` → `vinittailor/tracecloak` and `vinittailor/vibeshield_flutter` → `vinittailor/tracecloak_flutter` (GitHub redirects old URLs); local remotes updated. The local folder moves from `c:\Vicky\VibeShield` to `C:\Vicky\Projects\TraceCloak` (2026-12-03, done by the maintainer with VS Code closed). `C:\Vicky\Projects\` is the parent folder for all of the maintainer's projects; the GitHub profile repo lives at `C:\Vicky\Projects\vinittailor-profile`.
  - **Brand refresh (2026-12-20):** the icon keeps its shape (funnel, falling bits, shield, `****` field) but drops the neon gradient and glow for flat indigo `#5161D6`, graphite `#14161F` and amber `#F5B83D`. The wordmark is now Outfit Bold (SIL OFL), "Trace" in off-white or graphite and "Cloak" in indigo, tagline unchanged. Replaced in place under the same file names: `brand/TraceCloak_logo.png`, `brand/TraceCloak_icon.png`, the copies in `packages/flutter-sdk/assets/`, `packages/vscode-extension/media/icon.png`, and the JetBrains `pluginIcon.svg` / `pluginIcon_dark.svg` (now real vectors, before they wrapped a PNG). Masters in `brand/svg/`, guide in `brand/README.md`. The stores show the new icon only from each package's next release. `brand/social/` (already posted images) keeps the old look. Build scripts and the full PNG set live outside the repo in `marketing\projects\tracecloak\brand\logo\final\`.
  - **Brand assets (before 2026-12-20):** `brand/TraceCloak_logo.png` (banner: original artwork with the wordmark redrawn as "TraceCloak" in Poppins ExtraBold, SIL OFL; tagline unchanged) and `brand/TraceCloak_icon.png` (unchanged icon, renamed). Copies in `packages/flutter-sdk/assets/` (excluded from the pub archive) back the README banner via raw.githubusercontent.com; pub.dev shows it from the next `tracecloak` release.

- **pub.dev Publication Status:**
  - **Old package `vibeshield_flutter` 0.1.0:** published 2026-11-21 (monorepo commit `d5490d2`, public repo `56da63e`). To be marked Discontinued with `tracecloak` as replacement; retraction possible until ~2026-11-28.
  - Package Name: `tracecloak` — **published 2026-11-22** (https://pub.dev/packages/tracecloak; monorepo `7a4d2c0`, public repo `557286a`)
  - Version: `0.1.1` live on pub.dev; `0.1.2` (docs only: `ECOSYSTEM.md` + README "TraceCloak for VS Code, Cursor, Android Studio and the terminal" section linking the VS Code Marketplace, Open VSX, JetBrains plugin 36549, and the three npm packages) prepared 2026-12-03, compressed archive 57 KB, `dart pub publish --dry-run` clean apart from uncommitted files.
  - Live versions on every channel: `docs/HANDOFF.md` section 2.
  - Package Size: **~46 KB** compressed archive.
  - Dependencies: **100% Pure Dart** (`dio: ^5.11.1`). Zero native Android or iOS code.
  - Verification: `dart pub publish --dry-run` passed with **0 warnings and 0 errors**.
  - Static Analysis: `dart analyze` reports **0 issues**.
  - Ready to publish via: `cd packages/flutter-sdk && dart pub publish`.
  - **Release prep:** pub.dev returns 404 for `tracecloak`. GitHub push protection flagged Stripe's public sample test key in `test/audit_findings_test.dart`; it was allowed as "used in tests" on the public repo. `false_secrets: [/test/**]` in pubspec lets pub accept the fake keys in tests. `dart run tracecloak` verified from a consumer project (the old `dart run vibeshield` never worked; it needed `vibeshield_flutter:vibeshield`).
  - **Name screening (2026-11-22):** `tracecloak` free on pub.dev, npm (`@tracecloak/*`), VS Code and JetBrains marketplaces, GitHub org, YouTube; `tracecloak.dev` free, `tracecloak.com` registered by someone. No existing product found (look-alike: TraceCloud, requirements software). Trademark and X/Instagram handles not checked automatically.

- **Verified research notes (2026-11-21, flutter-sdk audit):**
  - gitleaks `config/gitleaks.toml` — MIT licence (© Zachary Rice). Patterns used as the basis for Dart rules: `gcp-api-key` `AIza[\w-]{35}`, `anthropic-api-key` `sk-ant-api03-[a-zA-Z0-9_\-]{93}AA`, `openai-api-key` (`sk-proj-`/`svcacct-`/`admin-` with `T3BlbkFJ` marker; widened in Dart for redaction recall), `stripe-access-token` `(?:sk|rk)_(?:test|live|prod)_[a-zA-Z0-9]{10,99}`, `github-pat`/`github-oauth`/`github-app-token` `gh[pousr]_[0-9a-zA-Z]{36}`, `github-fine-grained-pat` `github_pat_\w{82}`, Slack `xox[pe]`/`xoxb`/`xox[os]`, `private-key` `-----BEGIN[ A-Z0-9_-]{0,100}PRIVATE KEY…`, `aws-access-token` `(?:A3T[A-Z0-9]|AKIA|ASIA|ABIA|ACCA)[A-Z2-7]{16}`.
  - AI-ignore files: JetBrains AI Assistant officially supports `.aiignore` (gitignore syntax). `.aiexclude` is Gemini in Android Studio. No official vendor documentation found for `.claudeignore` (Claude Code uses permission deny rules in settings) or `.copilotignore` (Copilot content exclusion is configured in GitHub settings). The VS Code extension's `aiIgnore.ts` still omits `.aiignore` — follow-up.
  - `dart compile js` of a program importing `tracecloak` succeeds despite `dart:io` (stubbed); only `protectFromAi()` is unusable on web.
  - `String.fromEnvironment` is only reliable with a const key on AOT/web, so `MaskMode.fromEnvironment` supports only `TRACECLOAK_MODE`.

- **npm status:** `@tracecloak/core`, `@tracecloak/node-sdk`, `@tracecloak/console` **0.1.0 published 2026-12-03** (public, npm org `tracecloak`, owner `vinittailor`). Verified from a clean folder: `npx -y @tracecloak/core run --mode=full -- <cmd>` masks stdout/stderr; `@tracecloak/node-sdk` depends on `@tracecloak/core@0.1.0`. Unscoped `tracecloak` on npm is not taken by us. No provenance (private monorepo).
  - Release procedure: account 2FA is a security key only (no TOTP), and `pnpm publish` fails with `ERR_PNPM_OTP_SECOND_CHALLENGE`. Working path: `pnpm run build && pnpm pack` per package (rewrites `workspace:*`), then `npm publish <tgz> --access public --auth-type=web` with npm ≥ 10 and approve in the browser. Publish core first. New scoped packages took ~1–3 min to stop returning 404.
  - Known gap: the TS Stripe rules need 24+ chars after `sk_live_`, while the Dart package uses gitleaks' `{10,99}`, so short demo keys such as `sk_live_EXAMPLEkey1239fQ2` are not rule-matched by `tracecloak run`. Part of the open question on porting flutter-sdk rule fixes to `@tracecloak/core`.

- **Open questions:**
  - ~~Separate `tracecloak_dio` package?~~ Decided 2026-11-21: no — the Dio interceptor stays in `tracecloak`.
  - `tracecloak-ignore` matches anywhere on a line (also inside strings/URLs) and has no next-line form. Tightening it to comments only is pending the maintainer's decision.
  - Port the flutter-sdk audit fixes (key-aware sanitisation, span merging, short-secret partial mask, symbol-safe full mask) to `@tracecloak/core`? The rules part was done 2026-12-25.

---

## 5. Marketing & Launch Strategy

- **Social Announcement Timing:**
  - Hold LinkedIn / Twitter / Reddit public announcements until after the Diwali holiday period.
  - Optimal window: **Mid-next week (Tuesday or Wednesday, 9:00 AM – 11:00 AM IST)** when developers return to work and engagement peaks.
- **Published content:**
  - 2026-12-03: Dev.to blog #1 "How to Stop AI Coding Assistants from Leaking Your API Keys (4-Layer Defense Guide)" (canonical): https://dev.to/vinittailor/how-to-stop-ai-coding-assistants-from-leaking-your-api-keys-4-layer-defense-guide-j3l . Source: `C:\Vicky\Projects\marketing\projects\tracecloak\blog\blog-week1-seo.md` (outside the repo). Tags `ai, security, webdev, flutter` (Dev.to max 4). Cites GitGuardian State of Secrets Sprawl 2026 and OWASP Logging / Secrets Management cheat sheets (verified verbatim 2026-12-03). Pending: Hashnode (day 2–3) and Medium (day 5–7) with canonical → Dev.to; Bing Webmaster + Brave submit-url.
- **Key Positioning & Value Hooks:**
  1. *The AI Era ("Vibe Coding"):* IDE AI tools (Cursor, Copilot, Claude Code) read debug consoles and `.env` files, uploading raw keys to LLMs. TraceCloak stops this at the source.
  2. *Zero Production Overhead:* `enableInRelease: false` and Dart AOT tree-shaking guarantee 0 KB memory and 0% CPU overhead in release APKs and AABs.
  3. *Zero Native Code:* 100% Pure Dart means zero CocoaPods breaks, zero Android Gradle version incompatibilities, and instant multiplatform support (Android, iOS, Web, macOS, Windows, Linux).
  4. *Network Wire Safety:* Dio interceptor scrubs console logs without corrupting live `Authorization` headers sent to Stripe or backend APIs.

---

## 6. Future Release Workflow Cheat Sheet

Whenever updating `tracecloak` in the future:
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








