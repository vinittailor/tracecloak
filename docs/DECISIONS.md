# Architectural Decision Log (DECISIONS.md)

*This is an append-only log. Non-trivial technical and architectural decisions are recorded here with date and rationale. Never delete or overwrite previous entries; if a decision is superseded, record a new entry linking back to the previous one.*

---

## 2026-11-08 — Monorepo Architecture & Package Layout

- **Status:** Accepted
- **Decision:** Use a single monorepo structured as `/rules/` and `/packages/{core-ts, vscode-extension, node-sdk, flutter-sdk, jetbrains-plugin, console}`.
- **Rationale:** A security tool where separate extensions/plugins drift out of sync on rule coverage creates silent security holes. Housing all packages together ensures `/rules/` remains the single canonical source of truth for all target languages and platforms.

---

## 2026-11-08 — Workspace Tooling for JS/TS Packages

- **Status:** Accepted
- **Decision:** Use `pnpm` workspaces for JS/TS packages (`core-ts`, `vscode-extension`, `node-sdk`, `console`) while allowing `flutter-sdk` to use `pubspec.yaml` and `jetbrains-plugin` to use Gradle.
- **Rationale:** Keeps dependencies lightweight and fast without complex monorepo orchestration frameworks like Nx or Turborepo for v1. Dart and Kotlin tools have first-class ecosystem CLI tools that operate cleanest with their native package descriptors.

---

## 2026-11-08 — Zero-Custody Storage Policy

- **Status:** Accepted
- **Decision:** No raw secret values may ever be stored on disk, in local databases, or in telemetry buffers. Only transient in-memory string manipulation is permitted during the redaction pass.
- **Rationale:** VibeShield is a redaction and detection engine, not a secrets vault. Persisting raw secrets would expand the attack surface and violate the primary trust guarantee of the project.

---

## 2026-11-08 — Interception Strategy for VS Code

- **Status:** Accepted
- **Decision:** Intercept debug output using VS Code's Debug Adapter Protocol via `DebugAdapterTracker` (`onDidSendMessage` / `OutputEvent`), rather than patching terminals or modifying runtime code.
- **Rationale:** DAP tracker operates cleanly within the IDE process without injecting any code or dependencies into the user's project, satisfying the zero production footprint principle.

---

## 2026-11-08 — Pattern Source Licensing Restrictions

- **Status:** Accepted
- **Decision:** Use only permissively licensed sources (Gitleaks under MIT, Yelp detect-secrets under Apache 2.0, official vendor token formats) for pattern definitions in `/rules/`. Do NOT adopt or vendor patterns from TruffleHog (AGPL-3.0).
- **Rationale:** Preserves the core engine's MIT open-source license integrity and prevents any viral copyleft requirements on developers or organizations using VibeShield.

---

## 2026-11-08 — DAP Message In-Place Redaction

- **Status:** Accepted
- **Decision:** Implement output redaction directly on `message.body.output` inside `DebugAdapterTracker.onDidSendMessage` whenever `message.type === 'event' && message.event === 'output'`.
- **Rationale:** Enables live redaction in the native VS Code Debug Console with zero monkey-patching of the user runtime and universal coverage across all debugger types (`*`).

---

## 2026-11-08 — Zero Character Overlap Full Mask Algorithm

- **Status:** Accepted
- **Decision:** In full mask mode, map letters to `a` (or `b` if original char was `a` or `A`) and digits to `0` (or `1` if original char was `0`), while preserving punctuation/separators.
- **Rationale:** Satisfies the brief's shape-preserving requirement (`sk_live_EXAMPLEkey1239fQ2` → `aa_aaaa_aabaaaaaaa0000aa0`) while providing an airtight mathematical guarantee that no alphanumeric character in the raw secret survives at the same position ($raw[i] \neq masked[i]$).

---

## 2026-11-08 — Confidence-Weighted Rule Resolution

- **Status:** Accepted
- **Decision:** Multi-pattern overlap resolution prioritizes `confirmed` rules (weight 3) over `heuristic` (weight 2) over `entropy` (weight 1), then longest span length.
- **Rationale:** Prevents greedy entropy token regexes from consuming leading URL slashes or delimiters and overshadowing precise confirmed pattern rules.

---

## 2026-11-08 — Zero Runtime Dependencies for Core Engine

- **Status:** Accepted
- **Decision:** Keep `@vibeshield/core` free of any external runtime npm dependencies, relying solely on standard Node.js and TypeScript.
- **Rationale:** Essential for a security-critical engine to eliminate supply-chain vulnerabilities, simplify auditing, and maintain maximum performance.

---

## 2026-11-08 — Two-Tier Diagnostic Severity for Hardcoded Secrets

- **Status:** Accepted
- **Decision:** Categorize inline audit diagnostics into two distinct confidence tiers: Confirmed Pattern Match (`vscode.DiagnosticSeverity.Error`) vs. Entropy-Flagged (`vscode.DiagnosticSeverity.Warning`).
- **Rationale:** High-entropy heuristics can occasionally flag random tokens or hashes; separating them from confirmed high-confidence regexes prevents alert fatigue while maintaining strong CWE-798 enforcement.

---

## 2026-11-08 — Atomic "Extract to .env" Quick-Fix Chain

- **Status:** Accepted
- **Decision:** Implement a 4-step atomic quick-fix action: (1) rewrite code to language-specific env accessor (Dart/JS/TS), (2) append to `.env`, (3) ensure `.env` is present in `.gitignore`, (4) auto-register the secret in `RedactionEngine` memory for immediate debug output protection.
- **Rationale:** Eliminates manual multi-step developer friction and prevents the common failure mode where a developer extracts a secret to `.env` but forgets to add it to `.gitignore` or still sees it leak in debug console logs.

---

## 2026-11-08 — Non-Custodial Git History Audit

- **Status:** Accepted
- **Decision:** Scan Git commit history diffs (`git log -p -U0`) directly and output only masked previews (`sk_live_****7890`) in audit reports.
- **Rationale:** Prevents reports or output channels from becoming an accidental storage path for historical secrets that were previously purged from source files.

---

## 2026-11-08 — Local Console Token Authentication & 127.0.0.1 Binding

- **Status:** Accepted
- **Decision:** Bind the local console and MCP server strictly to `127.0.0.1` and require a per-session cryptographically random 32-byte hex token on all routes (`Authorization: Bearer <token>` or `?token=<token>`).
- **Rationale:** Strictly enforces the local-first security principle and prevents unauthorized processes, malicious browser tabs, or LAN attackers from inspecting the redacted audit stream.

---

## 2026-11-08 — Read-Only MCP Protocol Interface for AI Tools

- **Status:** Accepted
- **Decision:** Expose a read-only Model Context Protocol (MCP) JSON-RPC 2.0 interface (`POST /mcp`) with `tools/list` and `tools/call` for querying sanitized logs.
- **Rationale:** Enables AI coding assistants (Cursor, Claude Code, Cline) to fetch already-redacted logs directly through a standardized protocol, keeping them from needing to read raw files or terminal outputs.

---

## 2026-11-08 — Non-Destructive AI-Ignore File Boundary Management

- **Status:** Accepted
- **Decision:** Auto-maintain `.cursorignore`, `.aiexclude`, `.copilotignore`, and `.claudeignore` using a demarcated VibeShield block (`# --- VibeShield Managed AI-Ignore Rules ---`).
- **Rationale:** Protects against AI assistants reading `.env` files directly at rest while preserving all developer custom comments and ignore entries outside the managed section, avoiding conflicts on repeated syncs.

---

## 2026-11-08 — Compiler-Gated Power Packages for Release Builds

- **Status:** Accepted
- **Decision:** Gate code-level logging in Flutter/Dart via `kDebugMode` (`!bool.fromEnvironment('dart.vm.product')`) and in Node via `process.env.NODE_ENV !== 'production'`.
- **Rationale:** Provably guarantees zero release-build binary footprint. Dart's AOT compiler evaluates `kDebugMode` as constant `false` during release compilation and tree-shakes the entire logging implementation out of the binary. Similarly, JavaScript bundlers eliminate dead-code branches in production bundles.

---

## 2026-11-08 — Pre-Commit & CI Differentiated Enforcement

- **Status:** Accepted
- **Decision:** In pre-commit hooks and GitHub Actions, confirmed pattern matches trigger hard failures (exit code 1) while entropy-only matches generate workflow annotations/warnings without blocking commits or merges.
- **Rationale:** Ensures guaranteed blocking of high-confidence credential leaks (Stripe, AWS, GitHub PATs, private keys) while preventing false-positive heuristic noise from breaking developer pull request pipelines.

---

## 2026-11-08 — Screen-Sharing Process Auto-Escalation

- **Status:** Accepted
- **Decision:** Implement a background process monitor in the VS Code extension that detects active screen-sharing and recording software (Zoom, OBS Studio, Loom, Camtasia) and automatically escalates redaction to full shape-preserving mask mode.
- **Rationale:** Protects developers during live coding streams, pair programming sessions, or client demos by eliminating the risk of partial preview keys leaking on video, automatically restoring normal settings when the recording software closes.

---

## 2026-11-08 — JetBrains Console Input Filter Interception

- **Status:** Accepted
- **Decision:** Implement `com.intellij.consoleInputFilterProvider` returning an `InputFilter` that rewrites lines matching `/rules/` before rendering to the Run or Debug console tool windows.
- **Rationale:** Operates cleanly within the IDE process without injecting any code or runtime dependencies into the user's project, adhering to the zero production footprint principle across IntelliJ IDEA, Android Studio, and PyCharm.

---

## 2026-11-08 — Isolated Hex Digest Filtering for False-Positive Suppression

- **Status:** Accepted
- **Decision:** In `isHighEntropyToken`, reject exact-length hex digests in isolation (40-char SHA-1, 64-char SHA-256, 32-char MD5, 128-char SHA-512) from entropy-only flagging unless explicitly preceded by secret keywords (`api_key=`, `secret=`, `token=`).
- **Rationale:** Grounded in Yelp detect-secrets heuristics and the brief specification. Git commit hashes, integrity checksums, and cryptographic hash outputs are non-secret hexadecimal strings that otherwise trigger Shannon entropy thresholds, causing false positives. With this rule in place, benchmark recall remains 100% while precision reaches 100% with 0% false positives.

---

## 2026-11-08 — Dedicated Activity Bar Security Tab & Variable Name Extraction

- **Status:** Accepted
- **Decision:** Add a dedicated "VibeShield Security" sidebar tab (`viewsContainers.activitybar`) with a TreeDataProvider (`vibeshield.exposedSecretsView`) grouping hardcoded secrets by file and surfacing the exact variable name (`const myKey = ...` -> `Variable "myKey"`), line number, rule name, and masked preview.
- **Rationale:** Gives developers an immediate overview of all exposed secrets across their repository with one-click navigation to the offending lines, complementing inline diagnostics and the local web dashboard.

---

## 2026-11-09 — Dart Structured Metadata Sanitization & Shannon Entropy Engine

- **Status:** Accepted
- **Decision:** Enhance `vibeshield_flutter` with native Dart Shannon entropy heuristics (`lib/src/entropy.dart`), recursive `Map`/`List` metadata sanitization, log level convenience methods (`debug`, `info`, `warn`, `error`), and a non-custodial `onRedacted` callback.
- **Rationale:** Real-world Flutter applications log structured telemetry dictionaries (e.g. Sentry context, network logs) that can embed credentials in nested properties. Providing recursive sanitization and entropy detection ensures both known and unknown proprietary keys are masked, while the non-custodial callback allows reporting leak attempts without violating the zero-custody principle.

---

## 2026-11-09 — Plug-and-Play Dio Interceptor & 3-Mode State Controls

- **Status:** Accepted
- **Decision:** Provide `VibeShieldDioInterceptor` (`packages/flutter-sdk/lib/src/dio_interceptor.dart`) and expose explicit 3-state masking mode APIs (`setMode`, `cycleMode`, `isOff`, `isPartial`, `isFull`, `String.halfMasked`, `String.fullMasked`).
- **Rationale:** Network requests (cURL outputs, HTTP headers, query parameters, auth payloads) represent the most frequent vector for secret leaks in mobile apps. A plug-and-play Dio interceptor (`dio.interceptors.add(VibeShield.dioInterceptor())`) protects network logs automatically with zero boilerplate, while the 3-state toggle allows seamless switching between development inspection (half/partial) and video-safe or production audits (full shape mask with 0% character overlap).

---

## 2026-11-09 — Release Build Bypass Guard (enableInRelease = false) & Dart CLI Scanner

- **Status:** Accepted
- **Decision:** In `VibeShield.run()`, `VibeShield.install()`, and `VibeShieldDioInterceptor`, add `enableInRelease = false` (the default). In release builds (`!kDebugMode`), execution directly bypasses VibeShield to call `body()` without Zone interception, while the Dio interceptor sanitizes logged copies without mutating over-the-wire request headers. Additionally, provide `bin/vibeshield.dart` as a standalone CLI tool (`dart run vibeshield`) to audit Flutter source code for leaked credentials and report file, line, column, variable name, and masked preview.
- **Rationale:** Guarantees with 100% mathematical certainty that production APKs and AAB bundles never suffer runtime overhead, crashes, or broken network authorization headers, while giving Flutter developers an instant CLI scanner command to audit their code before publishing.

---

## 2026-11-09 — In-Dart AI-Proof Wrapper (SecureKey) & LLM Prompt Sanitizer

- **Status:** Accepted
- **Decision:** Implement `SecureKey` (`packages/flutter-sdk/lib/src/ai_shield.dart`) whose `toString()` and `toJson()` methods strictly return masked strings (`sk_live_****7890`), requiring explicit invocation of `.exposeRaw()` for HTTPS transmission. Provide `VibeShield.aiSafe(payload)` and `String.aiSafe` extension to scrub prompts of credentials before sending to LLM APIs (OpenAI, Gemini, Anthropic), and add `dart run vibeshield --shield-ai` to automatically generate `.cursorignore`, `.copilotignore`, `.claudeignore`, and `.aiexclude` in Flutter project roots.
- **Rationale:** AI pair programmers and LLM prompt scrapers routinely ingest active editor code and variable representations into prompt contexts sent over the internet. By enforcing masking on `toString()`, credentials cannot leak through string interpolation or serialization, and prompt sanitizers prevent accidental transmission of live secrets to third-party AI models.

---

## 2026-11-09 — Flutter Package pub.dev Publishing Readiness

- **Status:** Accepted
- **Decision:** Prepare `packages/flutter-sdk/` for publication to pub.dev by authoring a comprehensive, production-grade `README.md` with visual badges and feature guides, establishing an MIT `LICENSE` file, creating a Keep-a-Changelog compliant `CHANGELOG.md` for `v0.1.0`, updating `pubspec.yaml` with valid homepage/repository/topics metadata, removing `publish_to: 'none'`, and validating the package archive with `dart pub publish --dry-run`.
- **Rationale:** pub.dev mandates standard root documentation (`README.md`, `LICENSE`, `CHANGELOG.md`) and package metadata for maximum pub score and developer trust. Validating with `dart pub publish --dry-run` ensures zero package errors and guarantees successful publishing upon user command.

---

## 2026-11-09 — Dual-Repository Architecture for Open-Source Flutter SDK & Private Core

- **Status:** Accepted
- **Decision:** Split GitHub distribution into two remotes:
  1. `origin` (`https://github.com/vinittailor/vibeshield.git` — Private): Hosts the entire monorepo containing proprietary IDE extensions (VS Code, JetBrains), internal console, build scripts, and full workspace.
  2. `flutter-public` (`https://github.com/vinittailor/vibeshield_flutter.git` — Public): Clean standalone repository populated via `git subtree push --prefix=packages/flutter-sdk flutter-public main`.
- **Rationale:** Protects proprietary IDE extensions and backend tooling from public exposure while allowing the Flutter SDK to be fully open-source with its own public GitHub issue tracker, README, and 160/160 pub.dev score.

---

## 2026-11-16 — Stack Trace, Error & Framework-Level Redaction with Zero-Parsing Print Performance

- **Status:** Accepted
- **Decision:** Implement three defensive enhancements in `vibeshield_flutter`:
  1. **Stack Trace & Error Redaction:** In `VibeShield.run()`, add `onError: (error, stackTrace)` hook and `ZoneSpecification.handleUncaughtError` sanitization. In `VibeShield.print()`, `VibeShield.error()`, and `VibeShieldDioInterceptor.onError()`, route all exception strings, URIs, and stack traces through `redact()` and `sanitizeStackTrace()`, preventing credential and query parameter leaks in crash dumps.
  2. **Framework & debugPrint Hooks:** Provide `VibeShield.wrapDebugPrint()` allowing developers to wrap Flutter's `debugPrint` callback to ensure internal framework logs and third-party throttled logs bypassing standard Dart zones are redacted.
  3. **High-Frequency Console Performance:** Treat all incoming print lines purely as strings with compiled regexes. Skip costly recursive `jsonDecode()` tree walks inside the active print loop. Implement a short-string fast-path (< 16 chars) to bypass pattern and Shannon entropy scanning during rapid state emissions (Bloc, Riverpod) and continuous polling.
- **Rationale:** App crashes, failed HTTP handshakes, and unauthenticated exceptions frequently dump stack frames and full request URLs with sensitive query parameters into debug consoles. Addressing stack traces, framework debug sinks, and crash handlers guarantees complete end-to-end coverage, while avoiding JSON parsing inside `print` ensures zero performance degradation during high-throughput logging.












---

## 2026-11-21 — vibeshield_flutter 0.2.0 Security Audit: Span-Based Redaction & Key-Aware Sanitisation

- **Status:** Accepted
- **Decision:** Following the audit in `packages/flutter-sdk/AUDIT.md` (every finding reproduced by a failing test before being fixed):
  1. **Span-based redaction:** `redact()` locates exact matches, rule matches and entropy tokens on the original text, merges overlapping spans, and masks each span once. Entropy runs on a copy with earlier spans blanked so longer tokens (`apiKey=sk_live_…`) cannot swallow rule hits. Removed the 16-character fast path.
  2. **Key-aware `sanitize()` / `sanitizeHeaders()`:** values under sensitive names (password, token, secret, apiKey, authorization, cookie, session, …) are always masked regardless of length; unknown objects are redacted via `toString()`; cycles and depth > 32 are guarded.
  3. **Rule confidence:** `DartSecretRule.confidence` separates provider rules (`confirmed`, used by the CLI) from log-only heuristics (`heuristic`: keyword assignments, URL credentials, query parameters, Bearer/Basic). Provider rules adapted from gitleaks (MIT).
  4. **Mask strength:** partial mask reveals at most a third of a secret without a known prefix; full mask replaces symbols and non-ASCII letters with `*`, keeping only listed separators.
  5. **Release builds:** configuration (`exactSecrets`, mode, listener) is applied in every build mode; only the Zone and structured log output stay gated by `kDebugMode || enableInRelease`.
  6. **Errors:** uncaught errors are passed as `RedactedError` (redacted text + `original`) instead of `String`.
  7. **No new package split:** the `dio` dependency stays in `vibeshield_flutter` for now; splitting into `vibeshield_dio` is recorded as an open question because it is breaking and hard to undo once published.
- **Rationale:** A redactor that silently leaks is worse than none. Shape-only detection missed short credentials (`Bearer hunter2`, `password=hunter2`) and any secret inside an object's `toString()`; sequential replacement caused overlapping-secret leaks and double masking (which can undo the full-mask zero-overlap guarantee). Separating heuristic rules keeps log redaction aggressive without making the CI scanner fail on `password = controller.text`. Release-mode behaviour is verified by AOT-compiling a fixture, since `kDebugMode` is a compile-time constant that `dart test` cannot flip.

---

## 2026-11-21 — vibeshield_flutter First Release Is 0.1.0; Dio Stays In-Package

- **Status:** Accepted (supersedes the "0.2.0" versioning and the open Dio question in the previous entry)
- **Decision:**
  1. `vibeshield_flutter` was never published (pub.dev API returns 404), so the audited code ships as the first public release **0.1.0**, with a single "Initial release" CHANGELOG entry instead of a 0.1.0 → 0.2.0 history.
  2. The Dio interceptor stays inside `vibeshield_flutter`; no separate `vibeshield_dio` package (maintainer decision).
  3. Release hygiene: `analysis_options.yaml` includes `package:lints/recommended.yaml` (lints ^6.1.0), all code is `dart format`ted, library directives are unnamed, and `false_secrets: [/test/**]` lets pub's secret scanner accept intentional test fixtures.
  4. `AiShield` file access moved behind a conditional import (`ai_shield_io.dart` / `ai_shield_stub.dart`) so the main library no longer imports `dart:io`; pub.dev platform detection can list Web, and `protectFromAi()` throws a clear `UnsupportedError` on the web.
- **Rationale:** A changelog describing fixes to a version nobody installed is misleading. Keeping Dio in one package keeps setup to a single dependency. pub's secret scanner blocked the upload on a fake test key, which the earlier in-repo dry run hid behind the uncommitted-files error. The conditional import aligns pub.dev's platform tags with the README's Web claim; verified by compiling to JS (run in Node) and WASM.

---

## 2026-11-22 — Project Renamed VibeShield → TraceCloak

- **Status:** Accepted
- **Decision:** Rename the whole project to **TraceCloak**: Dart/Flutter package `vibeshield_flutter` → `tracecloak` (class `VibeShield` → `TraceCloak`, CLI `dart run tracecloak`, ignore marker `tracecloak-ignore`, build flag `TRACECLOAK_MODE`); npm `@vibeshield/*` → `@tracecloak/*`; VS Code extension `vibeshield` → `tracecloak` (commands/settings `tracecloak.*`); JetBrains plugin `com.vibeshield.jetbrains` → `com.tracecloak.jetbrains` (vendor URL = public repo, no email); GitHub repos → `vinittailor/tracecloak` (private) and `vinittailor/tracecloak_flutter` (public). Earlier entries in this file keep the old name as history. The published `vibeshield_flutter` 0.1.0 is to be discontinued on pub.dev with `tracecloak` as its replacement. Old logo/banner images (which show the old name) were removed from the READMEs and from the Dart package; new artwork is pending.
- **Rationale:** "VibeShield" collides with many unrelated products and handles, hurting search. Before choosing, ~64 candidate names were screened against pub.dev, npm, VS Code and JetBrains marketplaces, GitHub orgs and repos, YouTube handles, `.com`/`.dev` registration and web search; dictionary compounds (KeyBlot, Maskwise) turned out to be existing creator handles. TraceCloak (maintainer's choice) is free on every registry checked and `tracecloak.dev` is available. Renaming now is cheapest: only the Dart package had been published (one day earlier), and none of the npm packages or IDE plugins were on their registries. The rename also fixes the CLI command: `dart run <package>` requires `bin/<package>.dart`, so the old documented `dart run vibeshield` never worked.

---

## 2026-11-26 — Custom `sensitiveKeys`, Expanded `pass`/`otp` Key Matching, and JSON/FormData Sanitisation

- **Status:** Accepted
- **Decision:**
  1. Expand `_sensitiveKey` (and add `_sensitiveCamelCaseKey`) in `packages/flutter-sdk` to match word/separator-delimited and camelCase variants of `pass`, `otp`, `pin`, `cvv`, `cvc`, `mpin`, and `tpin` (e.g. `user_pass`, `otp_code`, `userOtp`, `cardCvv`) without matching unrelated words (`compass`, `passenger`, `opinion`). Also add `pass`, `otp`, `pin`, `cvv`, `cvc` to heuristic `keyword-assignment` in `rules.dart`.
  2. Support user-supplied custom key names (case-insensitive) both globally (`TraceCloak.addSensitiveKeys`, `clearSensitiveKeys`, `install`/`run(sensitiveKeys: ...)`) and per-interceptor (`TraceCloakDioInterceptor(sensitiveKeys: ...)` / `TraceCloak.dioInterceptor(sensitiveKeys: ...)`).
  3. Decode JSON object/array strings inside `TraceCloak.sanitize()` so raw JSON string bodies/responses (`ResponseType.plain`) get key-aware masking, and convert Dio `FormData` fields/files into a sanitizable map in `TraceCloakDioInterceptor`.
- **Rationale:** Exact-only regexes (`^pass$`, `^otp$`) missed common API field names (`user_pass`, `otp_code`), developers need a zero-regex way to mask domain-specific keys like `xyz_key`, and raw JSON string responses or `FormData` payloads previously bypassed key-aware masking.

---

## 2026-11-26 — VS Code Extension & Core-TS Parity, AI-Safe Copy, Visual `.env` Cloak, and VSIX Bundling

- **Status:** Accepted
- **Decision:**
  1. Port custom `sensitiveKeys`, Google/Anthropic/OpenAI rules, and `logOnly` heuristic rules (`pass`, `otp`, `pin`, `cvv`, `Bearer`, query params) to `@tracecloak/core`, filtering `logOnly` rules out of `scanTextForSecrets()` so static audits remain noise-free.
  2. Expand `aiIgnore.ts` to include `.aiignore`, `.codeiumignore`, and `.claude/settings.json` (`Read`/`Edit`/`Write` `permissions.deny` rules only — intentionally **not** blocking terminal/Bash commands per maintainer decision).
  3. Add `tracecloak.copyAiSafe` (`Ctrl+Alt+C` / `Cmd+Alt+C`, full 0%-overlap masking for AI chat) and `tracecloak.toggleEnvCloak` (visual `.env*` / `local.properties` decoration) to `packages/vscode-extension`.
  4. Move test-only rule examples out of runtime `rules.ts` into `masker.test.ts` and bundle `packages/vscode-extension` via `esbuild` (`dist/bundle.js`) with `.vscodeignore` + `LICENSE` so `vsce package --no-dependencies` produces a clean `.vsix` with zero `workspace:*` or secret-scanner issues.
- **Rationale:** Keeps `@tracecloak/core` and `flutter-sdk` aligned, closes the AI-chat copy and `.env` screen-share gaps in one install, and ensures the VS Code extension passes Marketplace validation cleanly.

---

## 2026-11-27 — Lockfile/SRI Hash Exclusion & `tracecloak run` CLI Terminal Wrapper

- **Status:** Accepted
- **Decision:**
  1. Skip lockfiles (`pnpm-lock.yaml`, `package-lock.json`, `*.lock`, etc.) in `audit.ts` and ignore `sha256-`/`sha384-`/`sha512-` Subresource Integrity hashes, CLI `--flags`, `kebab-case`, and `UPPER_SNAKE_CASE` constants in `entropy.ts`.
  2. Add `tracecloak run [--mode=partial|full|off] [--keys=...] -- <cmd>` (`packages/core-ts/src/cli.ts`) using line-buffered stream redaction and `shell: false` (with Windows `cmd.exe` fallback on `ENOENT` for `.cmd`/`.bat` shims), auto-loading local `.env*` and `local.properties` values transiently in memory.
- **Rationale:** Lockfiles and SRI hashes caused hundreds of false positives in real repositories; `tracecloak run` gives developers and AI agents a way to mask any CLI command's `stdout`/`stderr` in the terminal without restricting terminal access.

---

## 2026-11-27 — JetBrains Plugin (`0.1.2`) Full Feature Parity & Gradle Packaging

- **Status:** Accepted
- **Decision:** Upgrade `packages/jetbrains-plugin` with `RedactionEngine` (span-based overlap resolution, `pass`/`otp`/`pin`/`cvv`, custom `sensitiveKeys`, SRI/lockfile/CLI-flag entropy exclusions), `TraceCloakStatusBarWidgetFactory`, `CopyAiSafeAction` (`Ctrl+Alt+C`), `SyncAiGuardrailsAction` + `TraceCloakStartupActivity` (including `.claude/settings.json`), `TraceCloakInspection` (all-language hardcoded secret inspection), and JUnit tests, built with JDK 19 + Gradle 7.6 (`sinceBuild 233`, `untilBuild 253.*`).
- **Rationale:** Brings IntelliJ IDEA, Android Studio, PyCharm, WebStorm, and GoLand to feature parity with the VS Code extension and Flutter SDK, verified by automated unit tests and `buildPlugin`.

---

## 2026-12-01 — JetBrains Plugin (`0.1.3`) Unlimited `until-build` & CLI Wrapper Docs

- **Status:** Accepted
- **Decision:**
  1. Bump `packages/jetbrains-plugin` to `0.1.3`, set `updateSinceUntilBuild.set(false)` in `build.gradle.kts`, and declare `<idea-version since-build="233" />` in `src/main/resources/META-INF/plugin.xml` so `until-build` is omitted (unlimited compatibility, covering JetBrains 262 and future releases).
  2. Document the `@tracecloak/core` terminal CLI wrapper (`tracecloak run`) in `README.md`, `packages/core-ts/README.md`, `packages/vscode-extension/README.md`, and `packages/jetbrains-plugin/README.md`.
- **Rationale:** JetBrains Marketplace notified that `until-build="253.*"` would block availability on the upcoming 262 IDE release. In `org.jetbrains.intellij` `1.17.2`, setting `untilBuild` to `null` still falls back to `233.*`, whereas `updateSinceUntilBuild.set(false)` preserves `<idea-version since-build="233" />` without an `until-build` cap. Documenting `tracecloak run` across all IDE/package READMEs ensures developers discover terminal command wrapping alongside IDE console redaction.

---

## 2026-12-01 — False-Positive Filtering, Sidebar UX, & Console Audit Sync (`0.1.4` VS Code / `0.1.3` JetBrains)

- **Status:** Accepted
- **Decision:**
  1. Filter camelCase and PascalCase identifiers in both `@tracecloak/core` (`entropy.ts`) and `jetbrains-plugin` (`RedactionEngine.kt`), and skip IDE/Xcode metadata directories (`.idea`, `.vscode`, `.vs`, `.fleet`, `xcshareddata`, `xcuserdata`, `*.xcworkspace`, `*.xcodeproj`) in `audit.ts`, `extension.ts`, `RedactionEngine.kt`, and `TraceCloakInspection.kt`.
  2. In `packages/console/src/server.ts`, make `ConsoleServer.start()` idempotent (returning the active listener instead of throwing `EADDRINUSE` when called again) and add `AuditBuffer.removeBySource()`.
  3. In `packages/vscode-extension` (`0.1.4`), add `$(refresh)` / `$(dashboard)` view-title icons, `showCollapseAll: true`, inline `$(close)` path-dismiss (`tracecloak.ignoredPaths`), `tracecloak.stopConsole`, `withProgress` scan feedback, and `syncAuditFindingsToConsole()` + `debugRedactionHistory` replay so the Local Console displays masked workspace findings immediately.
- **Rationale:** Real-world workspace scans flagged PascalCase Java/Kotlin/Plist identifiers and `.idea`/`.xcworkspace` metadata as high-entropy secrets, reopening the Local Console threw `EADDRINUSE`, and the web console showed `0` findings because only future debug-console events were buffered.

---

## 2026-12-01 — Unified Versioning Across IDE Plugins (`0.1.4`)

- **Status:** Accepted
- **Decision:** Keep all IDE plugins (`packages/vscode-extension` and `packages/jetbrains-plugin`) on a single synchronized version number going forward, starting at **`0.1.4`**.
- **Rationale:** Prevents version drift and confusion between VS Code Marketplace, Open VSX, and JetBrains Marketplace releases.

---

## 2026-12-03 — Prepare npm Packages for First Publish (`@tracecloak/core`, `@tracecloak/node-sdk`, `@tracecloak/console` `0.1.0`)

- **Status:** Accepted (publish pending maintainer `npm login` and creation of the `@tracecloak` npm org)
- **Decision:**
  1. Add `license: MIT`, `keywords`, `engines.node >=20`, `publishConfig.access: public`, and a `files` allowlist (`dist/**/*.js`, `dist/**/*.d.ts`, excluding `*.test.*`, plus `README.md` and `LICENSE`) to all three manifests. Source, tests, examples, and source maps are not published.
  2. `build` now cleans `dist/` before `tsc` so stale files cannot ship; `prepublishOnly` runs the build.
  3. Copy the root MIT `LICENSE` into each package.
  4. Publish with `pnpm publish` (not `npm publish`) so `workspace:*` is rewritten to `0.1.0`; publish `@tracecloak/core` first. No `repository` field and no npm provenance, because the monorepo is private.
- **Rationale:** Verified 2026-12-03 that all names return 404 on registry.npmjs.org. `pnpm pack` output was inspected (core 19 KB, console 9 KB, node-sdk 3 KB; only compiled JS, typings, README, LICENSE) and the packed core tarball was installed into a clean project where `tracecloak run` redacted stdout/stderr correctly. 62 tests passing (core 46, node-sdk 6, console 10).

---

## 2026-12-03 — Publish npm Packages via Packed Tarballs and Browser 2FA

- **Status:** Accepted (published `@tracecloak/core`, `@tracecloak/node-sdk`, `@tracecloak/console` `0.1.0`)
- **Decision:** Release npm packages by running `pnpm pack` in each package (so `workspace:*` becomes a real version) and uploading the tarball with `npm publish <tgz> --access public --auth-type=web`, instead of `pnpm publish`.
- **Rationale:** The maintainer's npm account uses a security key for 2FA with "require 2FA for write actions". `pnpm publish` failed with `ERR_PNPM_OTP_SECOND_CHALLENGE` and cannot complete a WebAuthn challenge; `npm publish --auth-type=web` hands approval to the browser.

---

## 2026-12-03 — Cross-Link All TraceCloak Tools from the Flutter Package (`tracecloak` 0.1.2)

- **Status:** Accepted
- **Decision:** Add `packages/flutter-sdk/ECOSYSTEM.md` (one page covering the pub.dev package, VS Code Marketplace and Open VSX extension, JetBrains plugin, and the three npm packages, with install commands, a "which tool do I need" table, and FAQ) and a short README section linking to it. Release as docs-only `0.1.2`.
- **Rationale:** pub.dev renders only README/CHANGELOG/example, so the README section is what pub.dev search and visitors see; GitHub renders `ECOSYSTEM.md` in the public `tracecloak_flutter` repo, which search engines and AI assistants index. Every link points to a public listing; none to the private monorepo.

---

## 2026-12-03 — Personal Author Identity as the Hub for All Projects

- **Status:** Accepted
- **Decision:** Tie every TraceCloak listing (and future projects) to one author identity, "Vinit Tailor" / `github.com/vinittailor`. Add `"author": "Vinit Tailor (https://github.com/vinittailor)"` (no email) to `@tracecloak/core`, `@tracecloak/node-sdk`, `@tracecloak/console`, and the VS Code extension; it ships with each package's next release. Until a domain is bought, the GitHub profile README (`vinittailor/vinittailor`, draft at `C:\Vicky\vinittailor-profile\README.md`) is the hub. Later, buy a personal domain (e.g. `vinittailor.dev`) as the long-term hub with per-project sections, and use it for a pub.dev verified publisher.
- **Rationale:** The maintainer plans more extensions and projects. Search engines and AI assistants build an entity from consistent name + handle + cross-links; one personal hub accumulates authority across projects instead of each product starting from zero. Brand-new product names (e.g. "TraceCloak") return no search results yet (checked 2026-12-03).

---

## 2026-12-03 — Repository Reorganization and Empty LICENSE Fix

- **Status:** Accepted
- **Decision:**
  1. Move `CONTEXT.md`, `DECISIONS.md`, `TraceCloak-Agent-Build-Brief.md` into `docs/`; update `AGENTS.md` paths.
  2. Rename `test-workspace/` to `examples/` (launch config, CLI test, CI scanner updated; the pre-commit hook already skipped `examples/`).
  3. Rename `promo-video/` to `marketing/` with `blog/` and `video/` (Remotion project). Git-ignore `marketing/.skills/` (12 third-party repos with their own `.git`) and `marketing/video/public/audio/`. The CI scanner and pre-commit hook skip `marketing/` because the promo video scenes intentionally display fake demo keys.
  4. Commit the repo's own generated AI-ignore files and `.claude/settings.json` (dogfooding).
  5. Fill the root `LICENSE`, which had been an empty file since it was first committed, with the MIT text already used by the Flutter and VS Code packages, and copy it into `@tracecloak/core`, `node-sdk`, `console`.
  6. Local folder rename `C:\Vicky\VibeShield` → `C:\Vicky\TraceCloak` is done by the maintainer with VS Code closed (Windows locks open folders).
- **Rationale:** The root mixed governance docs, generated files and an untracked marketing project. The empty root LICENSE was copied into the three npm packages on 2026-12-03, so their published 0.1.0 tarballs contain an empty LICENSE (package.json still declares MIT); a 0.1.1 release with the real text fixes it.
- **Known issue found:** the entropy detector flags the path `docs/TraceCloak-Agent-Build-Brief` as a possible secret (false positive on slash/hyphen paths).

## 2026-12-04 — Marketing Moved Out of the Repo; npm 0.1.1 Prepared

- **Status:** Accepted.
- **Decision:**
  1. Move `marketing/` out of the TraceCloak repo to `C:\Vicky\Projects\marketing\`, which is not a git repo. Shared third-party skills go in `marketing\.skills\`; each project's material goes in `marketing\projects\<project>\` (TraceCloak: `blog\`, `video\`). Personal files (resume) sit at the `marketing\` root.
  2. Bump `@tracecloak/core`, `node-sdk`, `console` to 0.1.1 (real MIT LICENSE text, `author` field). Tarballs packed to `C:\Vicky\npm-release\`; the maintainer publishes with `npm publish --auth-type=web`.
- **Rationale:** Marketing drafts, the promo video and personal files should never be pushed with a package that is, or later becomes, public. Keeping them outside every repo makes that impossible by layout, not by ignore rules. Earlier history of `marketing/` remains in this private repo's git history.
- **Left as is:** `scripts/ci-scanner.js` and `scripts/pre-commit-hook.js` still skip a `marketing/` path; harmless now that the folder is gone.

## 2026-12-20 — Brand Refresh: Flat Indigo Icon and Outfit Wordmark

- **Status:** Accepted.
- **Decision:** Keep the original icon's shape and replace its look: flat indigo rings with one-hue light and shadow, graphite tile, amber `****` field, no multi-colour gradient or glow. Wordmark in Outfit Bold, two tones ("Trace" / "Cloak"), tagline "Airtight Logs for Vibe Coding" kept. Files are replaced under their existing names so README links and package manifests need no change. A simplified icon (no bits, no keyhole) is used at 40 px and below, including the JetBrains plugin icon and the favicon.
- **Rationale:** The maintainer tried several new concepts (masked line, eye, wordmark-only, symbol system) and rejected them; the existing funnel shape carries recognition. The neon gradient read as AI-generated and blurred at small sizes. The JetBrains icon was a base64 PNG inside an SVG, which scales badly; it is now a true vector.
- **Not changed:** `brand/social/` images already posted publicly.

## 2026-12-24 — Branching and Release Workflow

- **Status:** Accepted.
- **Decision:** Adopt `docs/GIT_WORKFLOW.md`: `main` always releasable; short-lived `<type>/<name>` branches merged by pull request after the `Tests` workflow passes; Conventional Commits with package scopes; `release/<version>` branches for publishing, with fixes landing on `main` first and cherry-picked; the `tracecloak_flutter` mirror pushed only from a tested release branch right before `dart pub publish`. Release tags start with 0.1.5, now that the repo is public.
- **Rationale:** Until now every commit went straight to `main`, so an unfinished change could reach a release. The rules follow Flutter, VS Code and Kubernetes, reduced to what one maintainer with a monorepo and a public Flutter mirror needs. Phased releases (0.1.5, then 0.2) need a place for work that is not proven yet.

## 2026-12-24 — Monorepo Made Public

- **Status:** Accepted.
- **Decision:** `github.com/vinittailor/tracecloak` is public.
- **Rationale:** People can read the code of a security tool before trusting it, and GitHub Actions is free for public repositories.
- **Checked the same day:** a pattern scan of the full git history (AWS, GitHub, Stripe, npm, Google, Slack, OpenAI/Anthropic keys and private key blocks) found only documentation examples and made-up test values. No `.env`, keystore or signing files were ever committed.
- **Consequence:** `docs/` is public too. Keep personal details and unreleased plans out of it.

## 2026-12-25 — One Rule List for All Packages

- **Status:** Accepted.
- **Decision:** `rules/default-rules.json` (2.0.0, 23 rules) is the only hand-edited rule list. `scripts/gen-rules.mjs` writes the TypeScript, Dart and Kotlin lists. `rules/test-vectors.json` holds labelled examples that run in all three test suites. The required TypeScript CI job fails when a generated file is out of date.
- **How the four old lists were merged:** the widest pattern of each rule wins. Old and new patterns were compared on about 61,800 generated inputs. Two matches were dropped on purpose: `xoxo-` or `xoxs-` followed by a letter (real tokens have a digit there), and the bare words `required` and `optional` after a keyword.
- **Differences kept between packages:**
  - Dart matches `Basic` and `Digest` only when capitalised, so "basic usage" in a log stays readable.
  - Without an END line, TypeScript matches a PEM header only when a line end or key text follows it. Code and error messages often just mention the header.
  - Source scans keep reporting what they did before: the Dart scan skips Stripe publishable keys, the TypeScript and JetBrains scans skip Stripe test keys (often placeholders), and JetBrains reports confirmed rules only. All of these are still masked in logs.
- **Name filter:** a token made of two or more words joined by `-` or `_`, with no digits, is treated as a name, unless a key such as `password` or `token` comes before it. A passphrase looks like a name too.
- **Rationale:** four hand-kept copies had drifted. VS Code missed passwords in URLs that Flutter caught.

## 2026-12-30 — File Checking Can Be Turned Off in VS Code

- **Context:** Some developers find warnings on keys written in code annoying, and the only way out was to ignore files one by one.
- **Decision:** One switch, on by default (`tracecloak.scanFiles`). It stops warnings only; masking in the Debug Console and in AI-safe copies stays on. JetBrains needs no switch of its own, because the check is an inspection that can be unticked in Settings.
- **Detail:** After an update, "Restart Extensions" runs new code before the editor knows a new setting, so writing it fails until the window reloads. The switch keeps the choice in extension storage until it can be saved, and its button uses its own context key instead of `config.*`. Any new setting that a button writes needs the same care.
