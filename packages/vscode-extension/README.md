# VibeShield for Visual Studio Code

> **IDE-native secret redaction keeping API keys and secrets out of AI coding assistants during "vibe coding," with zero custody of real secret values and zero footprint in release builds.**

---

## How It Works

VibeShield integrates directly into VS Code's **Debug Adapter Protocol (DAP)** using `vscode.debug.registerDebugAdapterTrackerFactory('*', ...)`:

1. **DAP Interception:** Whenever a debuggee process emits a log via `stdout`, `stderr`, or `console`, the DAP `OutputEvent` stream is intercepted in memory before it ever reaches the native VS Code Debug Console panel.
2. **Instant Redaction:** Matches against the canonical rule engine (`@vibeshield/core`), Shannon entropy detectors, and exact secrets parsed from workspace environment files.
3. **In-Place Mutation:** Replaces sensitive tokens directly within the protocol message. AI coding assistants (e.g. Cursor, Copilot, Cline, Continue) inspecting the editor or debug logs see only redacted values.
4. **Zero Code Injection:** No packages or dependencies are injected into your user application.

---

## Features

### 1. 3-State Masking Toggle
- **Partial (Default):** Preserves key prefixes and suffixes to distinguish between keys during active debugging (`sk_live_51Hc29KJ8f3ks9fQ2` → `sk_live_****9fQ2`).
- **Full (Shape-Preserving Airtight):** Letters and digits are replaced with shape class placeholders while keeping delimiters (`sk_live_51Hc29KJ8f3ks9fQ2` → `aa_aaaa_00aa00aa0a0aa0aa0`). Guarantees **zero character-level overlap**.
- **Off:** Passes raw console output without redaction.

### 2. Status Bar Item & Shortcuts
- Status bar indicator on the right: `$(shield) VibeShield: Partial`
- Click the status bar item or press **`Ctrl+Alt+S`** (`Cmd+Alt+S` on macOS) to instantly cycle modes:
  $$\text{Off} \longrightarrow \text{Partial} \longrightarrow \text{Full} \longrightarrow \text{Off}$$

### 3. Right-Click: "Always Treat Selection as Secret"
- Highlight any sensitive string in the editor, right-click, and select **"VibeShield: Always Treat Selection as Secret"**.
- Saves the token to your workspace settings (`vibeshield.exactSecrets`), instantly redacting it from all debug console streams without modifying any source code files.

### 4. Real-Time Inline Diagnostics (CWE-798)
- Real-time inline warnings/errors on hardcoded credentials in open source files.
- Two distinct severity tiers:
  - **Confirmed Pattern Match (Error):** High confidence (e.g. `sk_live_`, `ghp_`, `AKIA...`).
  - **Entropy-Flagged (Warning):** High-entropy random tokens, easily dismissed.
- Supports inline exclusion with `// vibeshield-ignore` or `# vibeshield-ignore`.

### 5. One-Click Quick-Fix: "Extract to .env"
When hovering over a detected secret, select the **Quick Fix** (`Ctrl+.` or `Cmd+.`):
- **Single Action Chain:**
  1. Replaces hardcoded secret in code with language-appropriate syntax (`process.env.KEY` in JS/TS, `Platform.environment['KEY']` in Dart).
  2. Appends `KEY="<secret>"` to `.env` in the workspace root.
  3. Verifies `.gitignore` and automatically appends `.env` if not already ignored.
  4. Ingests the new secret into the live redaction engine immediately, keeping console streams clean.

### 6. Full Git History & Workspace Audit Commands
- `VibeShield: Scan Git History for Leaked Secrets`: Scans all past commits via `git log -p` for secrets committed in old revisions (even if deleted in HEAD). Displays full report with commit hashes and authors.
- `VibeShield: Scan Workspace Files for Hardcoded Secrets`: Runs a static scan across all project files on demand.

### 7. False-Positive Allowlist
- Quick-fix action **"Mark as not a secret (Allowlist false positive)"** records the token in workspace settings (`vibeshield.allowlist`) and removes the warning immediately.

### 8. Zero-Config Environment Ingestion
- Automatically scans for `.env`, `.env.*`, `local.properties`, `Info.plist`, `google-services.json`, and `GoogleService-Info.plist` in the workspace root.
- Watches these files for changes and reloads exact matches into the redaction engine immediately.

---

## Configuration Settings

- `vibeshield.mode`: Default masking mode (`"partial"`, `"full"`, or `"off"`).
- `vibeshield.exactSecrets`: List of exact strings to treat as secrets.
- `vibeshield.autoDetectEnvFiles`: Automatically ingest secrets from root `.env` / configuration files (default: `true`).

---

## Development & Testing

```bash
# Build extension
pnpm run build

# Run unit and DAP integration tests
pnpm run test
```

