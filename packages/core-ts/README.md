# @tracecloak/core

> **Language-agnostic secret detection and redaction engine with zero custody, zero network calls, and zero external runtime dependencies.**

---

## Features

- **Pattern Library:** Detects AWS, Stripe, GitHub PATs, Slack, JWTs, Database connection URLs, and PEM private key blocks.
- **Shannon Entropy Fallback:** Detects high-entropy random keys (Base64/Hex) while ignoring UUIDs, words, and normal code identifiers.
- **Exact Match Ingestion:** Accepts lists of known secrets (from `.env` files or user selections) for guaranteed redaction.
- **Static Code Audit Engine (`scanTextForSecrets`):**
  - Scans open code files for hardcoded credentials (**CWE-798**).
  - Categorizes findings by confidence: **Confirmed pattern match** (high severity) vs. **Entropy-flagged** (medium severity).
  - Generates suggested `.env` variable names (`STRIPE_SECRET_KEY`).
  - Supports inline ignore directives (`// tracecloak-ignore`) and false-positive allowlists.
- **Git History Scanner (`scanGitHistory`):**
  - Scans commit diffs across historical commits to identify deleted or old leaked secrets.
  - Returns structured, non-custodial findings (commit, author, date, file, line, rule, masked preview).
- **Two Masking Modes:**
  - `partial`: Preserves prefixes and suffixes for debug disambiguation (e.g. `sk_live_****9fQ2`).
  - `full`: Shape-preserving mask replacing letters with `a` (or `b`) and digits with `0` (or `1`), guaranteeing **zero character-level overlap**.
- **Audit Metadata Stream:** Emits non-custodial telemetry events (category, severity, CWE-798 / CWE-532, timestamp) with zero raw secret persistence.

---

## Installation

```bash
pnpm add @tracecloak/core
```

---

## Terminal CLI Wrapper (`tracecloak run`)

Mask secrets in any terminal command's `stdout` and `stderr` with line-buffered streaming and transient `.env*` / `local.properties` loading:

```bash
# Partial mask (default)
npx @tracecloak/core run -- node app.js

# Full zero-overlap mask + custom sensitive keys
npx @tracecloak/core run --mode=full --keys=xyz_key,mpin -- flutter run
```

---

## Quick Example

```typescript
import { RedactionEngine } from '@tracecloak/core';

const engine = new RedactionEngine({
  defaultMode: 'partial',
  onRedact: (event) => {
    console.log(`Redacted ${event.ruleName} [${event.cwe}]`);
  }
});

// Live redaction pass
const result = engine.redact('Stripe key: sk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890');
console.log(result.text);
// Output: Stripe key: sk_live_****7890

// Switch to shape-preserving full mask
engine.setMode('full');
const fullResult = engine.redact('Stripe key: sk_live_51Hc29KJ8f3ks9fQ2');
console.log(fullResult.text);
// Output: Stripe key: aa_aaaa_00aa00aa0a0aa0aa0
```

---

## Security Guarantees

1. **Zero Custody:** Raw secrets are processed only in memory during a single string pass and never stored on the engine or in event records.
2. **Zero Character Overlap:** In `full` mask mode, every alphanumeric character is guaranteed to differ from the original input character.
3. **No Network:** 100% offline, synchronous, pure text transform.

