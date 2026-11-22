# tracecloak-jetbrains

> **JetBrains IDE plugin for TraceCloak — native Run and Debug console secret redaction using the `ConsoleInputFilterProvider` API.**

---

## How It Works

1. **Console Stream Interception:** Implements `com.intellij.consoleInputFilterProvider` via `TraceCloakInputFilterProvider`.
2. **Pre-Render Rewriting:** Intercepts console chunks before display in the Run and Debug tool windows, applying the canonical pattern rules (`/rules/`).
3. **Zero Code Injection:** Intercepts output at the IDE UI layer without modifying runtime dependencies or injecting code into user applications.

---

## Masking Modes

- **Partial Preview:** `sk_live_51Hc29KJ8f3ks9fQ2` → `sk_live_****9fQ2`
- **Full Shape-Preserving Mask:** `sk_live_51Hc29KJ8f3ks9fQ2` → `aa_aaaa_00aa00aa0a0aa0aa0`

---

## Building

```bash
./gradlew buildPlugin
```

