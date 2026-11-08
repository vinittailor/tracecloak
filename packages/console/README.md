# @vibeshield/console

> **Local dashboard and read-only MCP-shaped API for VibeShield with zero custody, zero network exposure, and token authentication.**

---

## Features

- **Strictly Localhost (127.0.0.1):** Server is hard-coded to reject any binding other than `127.0.0.1`.
- **Random Per-Session Auth Token:** 32-byte cryptographically random token generated at server startup. All endpoints (REST, Dashboard, MCP) require `Authorization: Bearer <token>` or `?token=<token>`.
- **Live Local Dashboard:** Clean browser-based UI showing real-time redacted audit events, category filters, and CWE-798/532 stats.
- **Model Context Protocol (MCP) Server (`POST /mcp`):**
  - Read-only tools for AI assistants (Cursor, Claude Code, Cline, etc.):
    - `get_redacted_logs`: Accesses sanitized logs without revealing raw credentials.
    - `search_logs`: Search by rule name, CWE, or text.
    - `get_audit_summary`: Returns compliance counts.
- **Zero Custody:** Ring buffer maintains only masked previews (`sk_live_****9fQ2`) in memory. Never persists secrets to disk.

---

## Usage

```typescript
import { ConsoleServer } from '@vibeshield/console';

const server = new ConsoleServer({ port: 4242 });
const { url, token } = await server.start();

console.log(`Dashboard: ${url}`);
```

