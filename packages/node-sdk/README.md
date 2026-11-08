# @vibeshield/node-sdk

> **Node.js logging utility with zero production footprint and automatic credential redaction for AI-assisted development.**

---

## Features

- **`SecureLog.print(...)`:** Structured logging that scans and recursively redacts strings, objects, arrays, and Error stack traces.
- **`SecureLog.mask(...)`:** Single-value redaction helper (`partial` or `full` shape-masking).
- **Zero Production Footprint:** Gated by `process.env.NODE_ENV !== 'production'` allowing bundlers (Webpack, Vite, esbuild, Rollup) to completely eliminate debug branches in production builds.

---

## Installation

```bash
pnpm add @vibeshield/node-sdk
```

---

## Quickstart

```typescript
import { SecureLog } from '@vibeshield/node-sdk';

// Automatically redacts secrets in objects and strings during development
SecureLog.print('User payment payload:', {
  user: 'alice',
  apiKey: 'sk_live_51Hc29KJ8f3ks9fQ2ABCDEF1234567890'
});

// Single value masking
const masked = SecureLog.mask('sk_live_51Hc29KJ8f3ks9fQ2', 'full');
// Result: aa_aaaa_00aa00aa0a0aa0aa0
```

