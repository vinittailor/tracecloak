# VibeShield — Agent Build Brief


## What this is

An IDE-native secret-redaction system that keeps API keys and secrets out of AI coding assistants' view during "vibe coding," with zero custody of real secret values and zero footprint in release builds.

## Core principles (non-negotiable — read before writing any code)

1. **Zero custody.** Never store a real secret value anywhere except transiently in memory during a single redaction pass. No vault, no proprietary storage path.
2. **Zero production footprint.** Nothing in this project may change release-build behavior. Any code-level hook must compile out via build-mode gating the host language's compiler can prove removes it (e.g. Dart's `kDebugMode` tree-shaking).
3. **Local-first.** No network calls anywhere in the default build. Any local server binds to `127.0.0.1` only and requires a per-session auth token.
4. **Language-agnostic core.** The redaction/detection engine must not assume anything about the language producing the text it processes.

## Architecture (3 tiers)

1. **Core engine** — pattern library (AWS, Stripe, GitHub, JWT, DB connection strings, private key blocks) + entropy-based fallback + key-name heuristics + exact-match against known env sources + two mask modes (partial preview, full shape-mask) + source/provenance tagging. Pure text in, redacted text + metadata out. No IDE or language dependency.
2. **IDE adapters** — VS Code first, via the Debug Adapter Protocol's `OutputEvent` stream (debug adapter tracker), redacting before anything reaches the Debug Console panel. JetBrains next, via the `ConsoleFilter` API. No code is ever injected into the user's project for this layer.
3. **Power packages** — optional, per-language. Flutter/Dart (pub.dev) and Node (npm) first. Provide `SecureLog.print()` (structured, auto find-and-replace across a message/object) and `SecureLog.mask()` (single-value convenience). Gated by `kDebugMode` (Dart) / `NODE_ENV !== 'production'` + bundler dead-code elimination (Node), so release builds are provably unaffected regardless of dev error.

## Setup model (keep this minimal — it's the whole pitch)

- IDE plugin: zero-config on install. Auto-detects `.env`, `local.properties`, `Info.plist`, `google-services.json`, `GoogleService-Info.plist` in the project root for exact-match tightening. Live debug-console redaction works immediately via pattern/entropy/key-name detection alone — no URL, no path, no setup required.
- Optional tightening: a committed `.secretshield.yml` for custom paths/patterns or team-wide shared rules — opt-in, never required.
- Power packages: opt-in, added as a normal dependency, used via explicit `SecureLog.print()` / `SecureLog.mask()` calls where finer control is wanted.

## Masking modes

- **Partial** (default): `sk_live_51Hc29KJ8f3ks9fQ2` → `sk_live_****9fQ2` — keeps enough to disambiguate between similar keys.
- **Full** (shape-preserving): `sk_live_51Hc29KJ8f3ks9fQ2` → `aa_aaaa_00aa00aa0a0aa0aa0` — letters/digits replaced by class placeholders, separators kept, zero real characters survive.
- Cycled by one toggle: `off → partial → full`. Auto-escalates to **full** when screen-share/recording software (Zoom, OBS, Loom) is detected running, regardless of the dev's manual setting.

## Feature list — build in this order

### Phase 1 — Core engine + VS Code adapter

- Pattern / entropy / key-name detection
- Live Debug Console redaction (DAP `OutputEvent` interception)
- Partial + full mask modes, 3-state toggle
- Status-bar toggle + keybinding
- Right-click "Always treat as secret" (zero-code marking, stored in workspace settings only)

### Phase 2 — Audit layer

- Inline diagnostics for hardcoded secrets in open source files
- Quick-fix: "Extract to .env"
- Full-repo + git-history scan command (catches secrets removed from current files but still in old commits)
- False-positive allowlist ("not a secret, don't ask again")

### Phase 3 — Local console

- Local dashboard (127.0.0.1-bound) showing the live, already-redacted audit stream — searchable, filterable by source/tag
- Local read-only API, MCP-server-shaped, so AI tools query redacted logs directly instead of reading raw output/files
- Random per-session auth token on the local API

### Phase 4 — AI-ignore-file auto-management

- Detects secret-bearing files and auto-maintains `.cursorignore`, `.aiexclude` (Android Studio/Gemini), Claude Code's ignore config, `.copilotignore`
- This is the layer that protects against an AI agent reading `.env` directly — the console/print layers can't catch that on their own

### Phase 5 — Power packages

- Flutter: `SecureLog.print()`, `SecureLog.mask()`; `kDebugMode`-gated; release always redacted regardless of flag state (same proven pattern as `live_log_care` on pub.dev)
- Node: same API shape; `NODE_ENV`-gated + bundler DCE + a CI lint backstop (Node has no compiler-level guarantee as strong as Dart's)

### Phase 6 — Hardening / CI

- Pre-commit hook + GitHub Action using the same core engine (catches secrets committed from the terminal, another editor, or a teammate without the plugin)
- Screen-share/recording detection → auto full-mask

## Security requirements for the tool itself

- Core engine open source — auditability is the actual trust guarantee
- The tool's own logs/diagnostics/crash reports go through the same redaction discipline as what it redacts for the user
- No telemetry by default; if ever added, opt-in and payload-free (counts/flags only, never log content)
- Minimal, pinned, vulnerability-scanned dependencies
- No raw secret value ever cached or written to disk — only masked forms persist anywhere

## Explicitly out of scope for v1

- Hosted/cloud console or account system
- Secret storage/vaulting of any kind — this is a detection + redaction tool, not a secrets manager
- Runtime secret injection into production builds

## Language / framework coverage

- Core engine and IDE-level redaction: language-agnostic from day one. It works on any text flowing through the Debug Console/Run panel regardless of what produced it — detection is text-pattern-based, not language-parsing-based.
- Audit-layer auto-fix (the "Extract to .env" refactor) is added per-language incrementally, starting with Dart and JS/TS; other languages still get the diagnostic, just without the one-click fix initially.
- Power packages are, by nature, per-language — Flutter/Dart and Node first, more added later based on demand.

## Threat model & v1 security checklist

For every feature, a concrete check before it counts as "done":

- **Local data never leaves the device** — check: run with network access blocked; confirm zero outbound connections during normal operation, verified by a process-level network monitor in CI.
- **No raw secret ever persisted** — check: after a full test session, grep the extension's storage/state directories and the console's local database for any real secret value that was processed; must return zero matches.
- **Local API unreachable without the token** — check: automated test hits the console's local API with no token and confirms it's rejected; also confirms the server binds only to `127.0.0.1`, never `0.0.0.0`.
- **Release build is provably unaffected** — check: build a release APK/bundle with and without the Flutter/Node power package installed, diff the output; zero behavioral or binary difference expected, since debug-gated code should tree-shake out entirely.
- **The tool's own logs are clean** — check: run the plugin itself under a debugger with verbose logging enabled, feed it known test secrets, inspect the plugin's own diagnostic/extension-host output for leakage.
- **Dependency supply chain** — check: automated `npm audit` / `pub outdated` / Gradle dependency-check on every CI run; manual review before adding any new dependency, biased toward zero-dependency for the core engine specifically.
- **False-positive rate tracked over time** — check: maintain a labeled test corpus (known secrets + known non-secrets like UUIDs and hashes), run it in CI, and track precision/recall per release so a regression from the full-mask work (or any change) shows up immediately.
- **Masking is airtight** — check: an automated test asserts zero character-level overlap between the raw input and the full-mask output, for every pattern in the rule set — not just spot-checked by eye.

## Expanded audit-layer features

- Real-time inline diagnostics scoped to currently open files first for performance; background-scans the rest of the workspace when idle.
- Two severity levels: **confirmed pattern match** (high confidence — e.g. a `sk_live_` prefix) vs. **entropy-flagged** (lower confidence, easily dismissed) — so one noisy warning type doesn't train devs to ignore all of them.
- Quick-fix chain, one action: Extract to `.env` → auto-add the new variable to `.gitignore` if not already covered → auto-register the key name with the redaction engine so it's masked in the console immediately, closing the loop in a single click.
- Full-repo + git-history scan as an explicit on-demand command (not automatic — history scans are slow on large repos), with a progress indicator and a report view: file, commit, line, pattern matched.
- CI mode: the same scanner runs headless as a GitHub Action — a confirmed-pattern match fails the build (or just annotates the PR, configurable); entropy-only matches annotate without failing, to avoid noisy CI blocking merges.

## What makes v1 different

- Existing MCP-secrets servers (AgentSecrets, secrets-mcp-server, Wundervault) solve "the AI never sees the value," but require migrating secrets into their vault/keychain first. VibeShield doesn't — zero migration, works on whatever `.env`/config setup already exists.
- Existing redaction libraries (redactenv, live_log_care) are single-language, code-level only. VibeShield covers the IDE/debug-console layer too — catching console/print output with zero code changes — plus the audit layer they don't have at all.
- Existing `.env`-blur extensions (env-shield) only blur files at rest. VibeShield covers live debug output, hardcoded-in-source detection, git history, and AI-ignore-file management — none of which they touch.
- No tool found in the current landscape combines live debug-console redaction + static hardcoded-secret audit + AI-ignore-file auto-management + a local, zero-custody console in one install. That combination, not any single feature alone, is the actual differentiator.

## Project structure (monorepo)

```
/rules/                  — shared secret-pattern definitions (YAML/JSON), single source of truth
/packages/
  core-ts/                — TypeScript detection/redaction engine (used by vscode-extension, node-sdk, console)
  vscode-extension/       — VS Code extension
  node-sdk/               — npm package (SecureLog for Node)
  flutter-sdk/            — Dart/Flutter pub.dev package (own implementation, reads /rules/)
  jetbrains-plugin/       — Kotlin/Gradle plugin (own implementation, reads /rules/)
  console/                — local dashboard + local MCP-shaped API
```

One repo, not five: a security tool where the VS Code and JetBrains versions drift out of sync on pattern coverage is worse than one that's merely incomplete. `/rules/` is the single canonical source every language implementation reads from — update a pattern once, not three times. JS/TS packages use pnpm workspaces; the Dart package keeps its own `pubspec.yaml` (Melos later if more Dart packages join); the JetBrains plugin keeps its own Gradle build as a separate module in the same repo. CI is path-filtered per package so a Dart-only change doesn't trigger a JetBrains rebuild. Each publishable artifact (VS Code Marketplace, JetBrains Marketplace, npm, pub.dev) keeps its own semver, but every build also records which `/rules/` version it shipped with — essential for debugging "did this version know about that pattern."

## Research & grounding (do this before Phase 1 — agent instructions)

Do not invent secret patterns, platform APIs, or publishing requirements from memory alone. Before writing the `/rules/` file or any adapter code, fetch and review the following, and keep the brief updated with what you find:

**Pattern sources** — merge useful rules into `/rules/`, don't vendor whole codebases:

- gitleaks (`gitleaks/gitleaks` on GitHub) — search for its current default ruleset file; it's a large, actively maintained regex library covering AWS, Stripe, GitHub, Slack, and dozens more providers.
- detect-secrets (Yelp's repository) — review its plugin list; each plugin documents the pattern/heuristic it uses for one secret type.
- TruffleHog (Trufflesecurity) — its detector list is useful specifically for understanding *verification* (confirming a matched string is a live, working credential, not just shape-matched) — note this as a possible v2 enhancement, not required for v1.
- Confirm each source's current license before adapting its patterns (both gitleaks and detect-secrets are permissively licensed as of general knowledge, but verify current terms rather than assuming).

**Security standards to ground the audit layer and checklist against:**

- OWASP's Secrets Management Cheat Sheet and Logging Cheat Sheet — use these to justify *why* each audit rule exists, not just that it exists.
- CWE-798 (Use of Hard-coded Credentials) and CWE-532 (Insertion of Sensitive Information into Log File) — the two formal weakness classes this whole project exists to prevent; reference them in code comments/docs so reviewers can see the audit layer maps to a recognized standard, not an arbitrary rule list.

**Current platform APIs** — fetch the live docs, don't rely on possibly-stale training knowledge:

- VS Code's Debug Adapter Protocol docs, specifically `OutputEvent` and `DebugAdapterTracker` — confirm the exact current interception hook before building the VS Code adapter.
- JetBrains Platform SDK docs for `ConsoleView` / `Filter` / `ConsoleFilterProvider` — confirm the current API shape before building the JetBrains adapter.
- Dart VM Service Protocol docs — confirm how Flutter DevTools currently taps the debug log stream, as the same mechanism is what the Flutter-specific redaction should reuse.

**Before publishing anything:**

- Check each marketplace's current publisher-verification and review requirements — VS Code Marketplace, JetBrains Marketplace, npm (provenance/2FA requirements), pub.dev — since a security tool is held to a higher review bar than an average extension and requirements change over time.

Treat this section as a standing instruction, not a one-time read: re-check these sources at the start of each phase, since rule sets and platform APIs both evolve over the life of the project.
