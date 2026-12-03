---
title: "How to Stop AI Coding Assistants from Leaking Your API Keys (4-Layer Defense Guide)"
published: true
description: "Stop Cursor and Claude Code from reading .env, mask API keys in VS Code and Flutter debug logs, and close CWE-798 leaks. Copy-paste configs included."
tags: ai, security, webdev, flutter
cover_image: https://raw.githubusercontent.com/vinittailor/tracecloak_flutter/main/assets/TraceCloak_logo.png
---

You're debugging a failed Stripe charge in a Flutter app. You ask Cursor or Claude Code what went wrong, and the agent does the sensible thing: it reads the Debug Console, opens `.env` to check the config, and runs `flutter run` again to reproduce the error. In about ten seconds, your live secret key, a user's JWT, and the keystore password from `key.properties` have all been sent to a cloud model as prompt context.

None of this needs a bug in the AI tool. Agents read whatever is in the workspace and whatever your code prints. This guide covers the places keys leak during AI-assisted Flutter and web development, the config that closes each one, and how to automate the setup without moving your secrets into a vault.

*Last updated: December 3, 2026.*

## How often do secrets leak in AI-assisted code?

GitGuardian's [State of Secrets Sprawl 2026](https://blog.gitguardian.com/the-state-of-secrets-sprawl-2026/) report, published March 17, 2026, counted 28.65 million new hardcoded secrets in public GitHub commits in 2025. That is a 34% increase over 2024 and, according to GitGuardian, the largest single-year jump it has recorded. Several findings point at AI tooling directly:

- Claude Code-assisted commits had a 3.2% secret-leak rate, against a 1.5% baseline across all public GitHub commits.
- Leaked secrets for AI services reached 1,275,105, up 81% year over year.
- MCP configuration files on public GitHub exposed 24,008 unique secrets, including 2,117 valid credentials.
- When GitGuardian retested secrets it had confirmed as valid in 2022, the validity rate in January 2026 was still above 64%. In other words, most leaked keys were never revoked and stayed usable for years.

"AI agents need local credentials to connect across systems, turning developer laptops into a massive attack surface," said Eric Fourrier, GitGuardian's CEO, in the [report announcement](https://blog.gitguardian.com/the-state-of-secrets-sprawl-2026-pr).

Those numbers only count secrets committed to public repositories. The leaks below also include debug output, terminal sessions and chat prompts, which no repository scan ever sees.

## Where API keys leak when an AI assistant is in the loop

Two weakness classes cover almost every case. [CWE-798](https://cwe.mitre.org/data/definitions/798.html) is the use of hard-coded credentials. [CWE-532](https://cwe.mitre.org/data/definitions/532.html) is sensitive information written to a log file. AI assistants make both worse because they read source files and log output as context, so a secret that only you used to see now reaches a third-party model.

In a typical Flutter project, the leaks come from five places:

1. **Secret files the agent opens directly.** `.gitignore` keeps `.env`, `key.properties`, `local.properties`, and `google-services.json` out of Git. It does nothing to stop Cursor indexing them or Claude Code calling its `Read` tool on them.
2. **The Debug Console.** Dio's `LogInterceptor` prints request headers by default, so `Authorization: Bearer ...` lands in the console on every call. So does a quick `print(response.data)` with a login response in it.
3. **Terminal output from agent-run commands.** When the agent runs `flutter run`, `curl -v`, or a seed script, everything on `stdout` and `stderr` goes into its context window.
4. **Hardcoded keys in Dart source.** A test key pasted into `main.dart` during prototyping is CWE-798, and autocomplete models read it on every keystroke until you move it.
5. **Copy-paste into chat and screen shares.** Pasting a 40-line stack trace into ChatGPT, or recording a Loom bug report with `.env` open in a tab.

## Layer 1: Block AI assistants from reading secret files

Each AI tool reads its own ignore or deny config. You need one per tool your team uses.

| Tool | Config file | Official support |
| :--- | :--- | :--- |
| Cursor | `.cursorignore` | Yes ([Cursor docs](https://cursor.com/docs/context/ignore-files)) |
| JetBrains AI Assistant | `.aiignore` | Yes, gitignore syntax ([JetBrains docs](https://www.jetbrains.com/help/ai-assistant/disable-ai-assistant.html)) |
| Gemini in Android Studio | `.aiexclude` | Yes ([Android Developers](https://developer.android.com/studio/gemini/aiexclude)) |
| Claude Code | `.claude/settings.json` (`permissions.deny`) | Yes ([Claude Code settings](https://code.claude.com/docs/en/settings)) |
| GitHub Copilot | Content exclusion in GitHub repo/org settings | Yes ([GitHub docs](https://docs.github.com/en/copilot/how-tos/configure-content-exclusion/exclude-content-from-copilot)); `.copilotignore` is a community convention |
| Others (Claude, Codeium) | `.claudeignore`, `.codeiumignore` | Community convention, no vendor docs found |

For Cursor, JetBrains, and Gemini, a gitignore-style list works:

```gitignore
# .cursorignore  (same content works for .aiignore and .aiexclude)
.env
.env.*
*.env
local.properties
key.properties
google-services.json
GoogleService-Info.plist
*credentials*.json
*secret*.json
*.pem
*.key
*.p12
*.keystore
*.jks
```

Claude Code ignores those files. It uses permission rules in `.claude/settings.json` instead:

```json
{
  "permissions": {
    "deny": [
      "Read(.env)",
      "Read(.env.*)",
      "Read(**/*.env)",
      "Read(**/key.properties)",
      "Read(**/local.properties)",
      "Read(**/google-services.json)",
      "Read(**/GoogleService-Info.plist)",
      "Read(**/*.keystore)",
      "Read(**/*.jks)",
      "Read(**/*.pem)",
      "Read(**/*.key)",
      "Edit(.env)",
      "Edit(.env.*)",
      "Write(.env)",
      "Write(.env.*)"
    ]
  }
}
```

These rules stop the `Read`, `Edit`, and `Write` tools. They don't stop an agent with shell access from running `cat .env`, which is why the next two layers matter even after this one is in place.

## Layer 2: Redact the Debug Console before it renders

Your app still has to load the real key to call the API, and anything that prints it ends up in the console the agent reads. OWASP's [Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) lists "Access tokens", "Authentication passwords", "Database connection strings" and "Encryption keys and other primary secrets" among data that "should usually not be recorded directly in the logs", and says it should instead be "removed, masked, sanitized, hashed, or encrypted". The [Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html) is stricter: secrets should "Never be logged". When an AI agent reads your Debug Console, every logged key becomes a CWE-532 leak to a third party.

The fix with no code changes is to filter at the IDE layer:

- **VS Code** exposes the [Debug Adapter Protocol](https://microsoft.github.io/debug-adapter-protocol/specification) stream through a [`DebugAdapterTracker`](https://code.visualstudio.com/api/references/vscode-api#DebugAdapterTracker). A tracker can rewrite `OutputEvent.body.output` before the Debug Console displays it.
- **JetBrains IDEs** (Android Studio, IntelliJ) allow a console input filter to rewrite Run and Debug console text before it's shown.

Both layers work for any language, because they see text rather than Dart or JavaScript objects. A Go `fmt.Println`, a Node `console.log`, and a Flutter `print` go through the same filter.

## Layer 3: Wrap terminal commands the agent runs

For commands an agent launches in a terminal, put a line-buffered filter between the process and the agent. The child process still gets the real environment, so API calls succeed, but `stdout` and `stderr` are redacted line by line before anything reads them.

With the TraceCloak CLI ([`@tracecloak/core`](https://www.npmjs.com/package/@tracecloak/core) on npm, Node 20+):

```bash
# Install once, or skip this and prefix commands with: npx @tracecloak/core
npm install -g @tracecloak/core

# Partial mask: sk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890 -> sk_live_****7890
tracecloak run -- node scripts/fetch-stripe.js

# Full shape-mask when an AI agent is reading the output
tracecloak run --mode=full -- curl -v https://api.example.com/auth

# Flutter, plus a custom key name your backend uses
tracecloak run --mode=full --keys=xyz_key -- flutter run
```

The CLI also loads `.env*` and `local.properties` values transiently, in memory, so it can match your exact secrets even when they don't look like a known provider format.

## Layer 4: Mask at the source in Flutter and Dart

IDE filters catch console text. They can't help when a secret goes into an AI prompt your app builds, into a crash report, or through a Dio log. For those cases, use the [`tracecloak`](https://pub.dev/packages/tracecloak) package on pub.dev. It's pure Dart (no Android or iOS native code) and under 60 KB compressed.

```bash
flutter pub add tracecloak
```

Wrap `runApp` so every `print()` inside the zone is redacted, including prints from packages, `async` callbacks, and timers:

```dart
import 'package:flutter/material.dart';
import 'package:tracecloak/tracecloak.dart';

void main() {
  TraceCloak.run(() => runApp(const MyApp()));
}

// Anywhere in the app:
print('Calling Stripe API with: sk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890');
// Debug Console: Calling Stripe API with: sk_live_****7890
```

Add the Dio interceptor. It logs a sanitized copy of each request and leaves the real request alone, so the server still receives the genuine `Authorization` header:

```dart
import 'package:dio/dio.dart';
import 'package:tracecloak/tracecloak.dart';

final dio = Dio()..interceptors.add(TraceCloak.dioInterceptor());

// Console:
// [INFO] [DIO-REQ] --> POST https://api.stripe.com/v1/charges |
//   metadata: {headers: {Authorization: Bearer sk_live_****7890}, ...}
```

Wrap long-lived keys in `SecureKey`, so string interpolation and `jsonEncode` only ever produce the mask:

```dart
final stripeKey = SecureKey('sk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890');

print('Config: $stripeKey');            // Config: sk_live_****7890
jsonEncode({'key': stripeKey});         // {"key":"sk_live_****7890"}

// Unwrap only for the real network call:
dio.options.headers['Authorization'] = 'Bearer ${stripeKey.exposeRaw()}';
```

If your app sends debug state to an LLM (a support bot, an in-app "explain this error" button), sanitize it first:

```dart
final safePrompt = rawContext.aiSafe;              // strings
final safeData = TraceCloak.aiSafe(debugStateMap); // maps, lists, objects
```

Finally, generate the Layer 1 ignore files from the command line:

```bash
dart run tracecloak --shield-ai   # writes .aiignore, .aiexclude, .cursorignore, etc.
dart run tracecloak               # scans the project for hardcoded keys (CWE-798), CI-friendly exit code
```

Two limits to know about. `TraceCloak.run()` doesn't intercept `stdout.write`, `dart:developer` `log()`, or code in another isolate unless you wrap that isolate's entry point too. And `TraceCloak.install()` only stores settings; `run()` is what intercepts `print()`.

### What happens in release builds

By default (`enableInRelease: false`), a release build calls your `body()` directly with no zone, and structured logs produce no output. The check uses `kDebugMode`, so the Dart compiler can tree-shake the debug path out. The package's test suite verifies this by AOT-compiling a fixture in release mode. Explicit `redact()` and `aiSafe()` calls keep masking in production, which is what you want for prompts and crash reports.

## Partial vs. full masking

Partial masking keeps a known provider prefix and the last few characters, so you can still tell two keys apart while debugging:

```text
sk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890  ->  sk_live_****7890
```

Full shape-masking replaces every letter and digit with a class placeholder and keeps separators:

```text
sk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890  ->  aa_aaaa_00aa00aa0a0aa0aa0baaaaa0000000001
```

The placeholder is chosen so it never equals the original character (an `a` in the input becomes `b`, a `0` becomes `1`), and automated tests assert 0% character overlap between input and output for every rule. Use full mode for screen shares, demos, and any output an AI agent will read. The VS Code extension switches to full mode on its own when it detects Zoom, OBS, or Loom running.

## Doing all of this in the IDE with TraceCloak

The VS Code extension and JetBrains plugin bundle Layers 1 to 3 into one install, with no config file required:

```bash
code --install-extension tracecloak.tracecloak
```

Get it from the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=tracecloak.tracecloak), or from [Open VSX](https://open-vsx.org/extension/tracecloak/tracecloak) for Cursor, Windsurf, and VSCodium. For Android Studio and IntelliJ, install [TraceCloak - Secret Redaction](https://plugins.jetbrains.com/plugin/36549-tracecloak--secret-redaction) from the JetBrains Marketplace.

What you get in VS Code, by command palette name:

- **TraceCloak: Sync AI Guardrails** writes `.cursorignore`, `.aiignore`, `.aiexclude`, `.copilotignore`, `.codeiumignore`, `.claudeignore`, and merges deny rules into `.claude/settings.json`. Your own lines in those files are left alone.
- **TraceCloak: Copy AI-Safe** (`Ctrl+Alt+C` / `Cmd+Alt+C`) copies the selection with full shape-masking, ready to paste into a chat.
- **TraceCloak: Toggle Visual .env Cloak** masks values in `.env*` and `local.properties` on screen.
- Inline diagnostics flag hardcoded secrets (CWE-798) in open files, with a quick fix that moves the value to `.env`, adds `.env` to `.gitignore`, and registers the key for console redaction.
- **TraceCloak: Scan Git History for Leaked Secrets** finds keys removed from current files but still present in old commits.
- An optional local dashboard and read-only MCP server bind to `127.0.0.1` only and reject any request without the per-session 32-byte token.

Detection combines provider patterns (Stripe, AWS, GitHub, Slack, Google, OpenAI, Anthropic, JWTs, PEM private keys, database URIs), adapted from the MIT-licensed [Gitleaks](https://github.com/gitleaks/gitleaks) ruleset, with an entropy fallback for unknown tokens and exact matching against values in your own `.env`.

## How the options compare

| | Secret vault / MCP secrets server | `.env`-blur extension | Code-only logger | TraceCloak |
| :--- | :---: | :---: | :---: | :---: |
| Works with your existing `.env` (no migration) | ❌ | ✅ | ✅ | ✅ |
| AI never sees the raw value, even via shell | ✅ | ❌ | ❌ | Partial (CLI wrapper covers agent-run commands) |
| Central storage and rotation of secrets | ✅ | ❌ | ❌ | ❌ |
| Live Debug Console redaction (VS Code, JetBrains) | ❌ | ❌ | ❌ | ✅ |
| Masks `print()` and network logs in app code | ❌ | ❌ | ✅ | ✅ (Flutter/Dart) |
| Manages `.cursorignore` and `.claude/settings.json` | ❌ | ❌ | ❌ | ✅ |
| Hardcoded-key (CWE-798) and git history scan | ❌ | ❌ | ❌ | ✅ |
| Nothing added to release builds | N/A | ✅ | Varies | ✅ (`kDebugMode` / `NODE_ENV !== 'production'`) |

If you already run a secrets manager, keep it. TraceCloak stores nothing, so it sits next to a vault without conflict: the vault controls where secrets live, and TraceCloak controls what gets printed and what the AI can open.

## FAQ

### What is TraceCloak?

TraceCloak is a free, local-first tool that masks API keys, tokens and passwords before AI coding assistants can read them. It ships as a VS Code and Open VSX extension, a JetBrains plugin, a Flutter/Dart package on pub.dev, and an npm CLI. It stores no secrets and adds nothing to release builds.

### Do AI coding assistants leak more API keys?

According to GitGuardian's State of Secrets Sprawl 2026 report, Claude Code-assisted commits on public GitHub leaked secrets at a 3.2% rate in 2025, against a 1.5% baseline for all public commits. Leaked AI-service keys rose 81% the same year, and total new hardcoded secrets grew 34% to 28.65 million.

### How do I stop Cursor from reading my .env file?

Create a `.cursorignore` file in the project root and list `.env`, `.env.*`, and `*.env`, plus any other secret files such as `local.properties` or `google-services.json`. Cursor then excludes those files from indexing and AI context. TraceCloak's "Sync AI Guardrails" command writes and maintains this file for you automatically.

### How do I stop Claude Code from reading my API keys?

Add `permissions.deny` rules to `.claude/settings.json`, such as `Read(.env)`, `Read(.env.*)`, and `Read(**/local.properties)`. These block Claude Code's `Read`, `Edit`, and `Write` tools on matching files. They don't block shell commands like `cat .env`, so wrap agent-run commands with `tracecloak run --mode=full` as well.

### How do I prevent API key leaks in the VS Code Debug Console?

Intercept the Debug Adapter Protocol output stream before the console renders it. A `DebugAdapterTracker` can rewrite `OutputEvent` text in place, masking keys without touching your source code. The TraceCloak extension does this for any language, using provider patterns, entropy detection, and exact matches against values in your local `.env` files.

### What is CWE-798?

CWE-798 is the MITRE weakness entry for hard-coded credentials: passwords, API keys, or tokens written directly into source code. With AI coding assistants it matters more, because the assistant reads that source as context and can send the key to a cloud model. Move such values into `.env` and scan for leftovers.

### Does .gitignore stop AI assistants from reading secrets?

No. `.gitignore` only controls what Git tracks. AI editors and agents read the files on disk, so an ignored `.env` is still visible to them. Each tool needs its own config: `.cursorignore` for Cursor, `.aiignore` for JetBrains AI Assistant, `.aiexclude` for Gemini in Android Studio, and `permissions.deny` for Claude Code.

### How do I hide API keys in Flutter debug logs?

Add the `tracecloak` package and wrap your app with `TraceCloak.run(() => runApp(const MyApp()))`. Every `print()` inside the zone is redacted, including prints from packages and async callbacks. For network logs, add `TraceCloak.dioInterceptor()` to Dio, which masks the logged copy while sending the real `Authorization` header to the server.

### Does TraceCloak affect Flutter release builds?

With the default `enableInRelease: false`, release builds skip the zone entirely and `TraceCloak.run()` calls your code directly. Structured logs produce no output. The gate uses `kDebugMode`, which the Dart compiler can tree-shake. Explicit `redact()` and `aiSafe()` calls keep working, so prompts and crash reports stay masked in production.

### Does TraceCloak store or upload my API keys?

No. TraceCloak holds secret values in memory only for a single redaction pass and writes only masked forms anywhere. It makes no network calls in its default build. The optional dashboard and MCP server bind to `127.0.0.1` and require a random 32-byte token generated for each session.

### Is it TraceCloak or TraceClock?

The name is TraceCloak, as in cloaking a trace or log line. People who hear it spoken often search for "TraceClock", which points to the same project. You can find the Flutter and Dart package at pub.dev/packages/tracecloak and the VS Code extension by searching "TraceCloak" in the Extensions view.

## Links

- Flutter / Dart package on pub.dev: https://pub.dev/packages/tracecloak
- CLI and Node engine on npm: https://www.npmjs.com/package/@tracecloak/core
- VS Code extension: https://marketplace.visualstudio.com/items?itemName=tracecloak.tracecloak
- Cursor / Windsurf (Open VSX): https://open-vsx.org/extension/tracecloak/tracecloak
- Android Studio / IntelliJ: https://plugins.jetbrains.com/plugin/36549-tracecloak--secret-redaction
- All TraceCloak tools in one page: https://github.com/vinittailor/tracecloak_flutter/blob/main/ECOSYSTEM.md
- Source for the Flutter SDK on GitHub: https://github.com/vinittailor/tracecloak_flutter
- Issues and feature requests: https://github.com/vinittailor/tracecloak_flutter/issues

## About the author

I'm Vinit Tailor, and I built TraceCloak after one too many screen shares with a `.env` file open. If you find a key format it misses, open an issue and I'll add a rule.

- GitHub: https://github.com/vinittailor
- LinkedIn: https://www.linkedin.com/in/vinittailor/
