# tracecloak-jetbrains

> **JetBrains IDE plugin (IntelliJ IDEA, Android Studio, PyCharm, WebStorm, GoLand) — live Run/Debug console secret redaction, Copy AI-Safe, AI Guardrails sync, and all-language hardcoded secret inspection.**

---

## Features

1. **Live Run & Debug Console Masking:** `TraceCloakInputFilterProvider` intercepts console output before rendering across all languages, masking provider keys, `pass`/`otp`/`pin`/`cvv`, `.env*`/`local.properties` secrets, custom `sensitiveKeys`, and high-entropy tokens.
2. **Status Bar Mode Toggle:** Click `TraceCloak: Partial` in the bottom status bar to cycle `Off → Partial → Full`.
3. **Copy AI-Safe (`Ctrl+Alt+C`):** Right-click or press `Ctrl+Alt+C` to copy code/logs with secrets masked before pasting into Claude, ChatGPT, or Gemini.
4. **AI Guardrails Sync:** Automatically creates/updates `.aiignore`, `.aiexclude`, `.cursorignore`, `.codeiumignore`, `.copilotignore`, `.claudeignore`, and `.claude/settings.json` (`Read`/`Edit`/`Write` `permissions.deny` rules).
5. **Hardcoded Secret Inspection:** Flags exposed credentials (`CWE-798`) in the editor (ignoring lockfiles and `// tracecloak-ignore` comments).

---

## Masking Modes

- **Partial Preview:** `sk_live_EXAMPLEkey1239fQ2` → `sk_live_****9fQ2`
- **Full Shape-Preserving Mask:** `sk_live_EXAMPLEkey1239fQ2` → `aa_aaaa_aabaaaaaaa0000aa0`

---

## Building

```bash
./gradlew buildPlugin
```

---

## Terminal CLI Wrapper (`tracecloak run`)

Need to mask secrets in **regular terminal commands** (e.g. `npm run dev`, `flutter run`, `python app.py`) outside the Run/Debug console? Use the sibling **`@tracecloak/core`** CLI wrapper:

```bash
# Install globally or run via npx/pnpm
npx @tracecloak/core run -- node app.js
npx @tracecloak/core run --mode=full --keys=xyz_key -- flutter run
```

It streams `stdout`/`stderr` line-by-line with zero raw secret persistence and auto-loads `.env`, `.env.local`, `.env.development`, and `local.properties` into memory.

