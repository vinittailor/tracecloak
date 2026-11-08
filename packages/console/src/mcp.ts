import { AuditBuffer } from './buffer.js';

export interface JsonRpcRequest {
  jsonrpc: '2.0';
  id?: string | number | null;
  method: string;
  params?: any;
}

export interface JsonRpcResponse {
  jsonrpc: '2.0';
  id?: string | number | null;
  result?: any;
  error?: {
    code: number;
    message: string;
    data?: any;
  };
}

export class McpHandler {
  constructor(private buffer: AuditBuffer) {}

  public handleRequest(req: JsonRpcRequest): JsonRpcResponse {
    const id = req.id ?? null;

    switch (req.method) {
      case 'initialize':
        return {
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: '2024-11-05',
            capabilities: {
              tools: {},
              resources: {},
            },
            serverInfo: {
              name: 'vibeshield-local-console',
              version: '0.1.0',
            },
          },
        };

      case 'tools/list':
        return {
          jsonrpc: '2.0',
          id,
          result: {
            tools: [
              {
                name: 'get_redacted_logs',
                description: 'Retrieve recent debug console and security audit logs with credentials already redacted.',
                inputSchema: {
                  type: 'object',
                  properties: {
                    limit: { type: 'number', description: 'Maximum number of log events (default 50)' },
                    category: { type: 'string', description: 'Filter by category: payment, cloud, auth, database, crypto' },
                  },
                },
              },
              {
                name: 'search_logs',
                description: 'Search redacted logs by rule ID, CWE tag, source, or text.',
                inputSchema: {
                  type: 'object',
                  properties: {
                    query: { type: 'string', description: 'Keyword to search across logs' },
                    severity: { type: 'string', description: 'Filter by severity: high, medium, low' },
                  },
                  required: ['query'],
                },
              },
              {
                name: 'get_audit_summary',
                description: 'Get total redaction counts, categories, and security compliance breakdown (CWE-798, CWE-532).',
                inputSchema: { type: 'object' },
              },
            ],
          },
        };

      case 'tools/call': {
        const { name, arguments: args } = req.params || {};

        if (name === 'get_redacted_logs') {
          const limit = args?.limit ?? 50;
          const category = args?.category;
          const logs = this.buffer.query({ limit, category });
          return {
            jsonrpc: '2.0',
            id,
            result: {
              content: [
                {
                  type: 'text',
                  text: JSON.stringify(logs, null, 2),
                },
              ],
            },
          };
        }

        if (name === 'search_logs') {
          const query = args?.query ?? '';
          const severity = args?.severity;
          const logs = this.buffer.query({ search: query, severity });
          return {
            jsonrpc: '2.0',
            id,
            result: {
              content: [
                {
                  type: 'text',
                  text: JSON.stringify(logs, null, 2),
                },
              ],
            },
          };
        }

        if (name === 'get_audit_summary') {
          const stats = this.buffer.getStats();
          return {
            jsonrpc: '2.0',
            id,
            result: {
              content: [
                {
                  type: 'text',
                  text: JSON.stringify(stats, null, 2),
                },
              ],
            },
          };
        }

        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32601, message: `Tool not found: ${name}` },
        };
      }

      case 'resources/list':
        return {
          jsonrpc: '2.0',
          id,
          result: {
            resources: [
              {
                uri: 'vibeshield://logs/recent',
                name: 'Recent Redacted Logs',
                mimeType: 'application/json',
                description: 'Stream of recent sanitized logs with zero custody of raw secrets.',
              },
            ],
          },
        };

      case 'resources/read': {
        const uri = req.params?.uri;
        if (uri === 'vibeshield://logs/recent') {
          const logs = this.buffer.query({ limit: 100 });
          return {
            jsonrpc: '2.0',
            id,
            result: {
              contents: [
                {
                  uri,
                  mimeType: 'application/json',
                  text: JSON.stringify(logs, null, 2),
                },
              ],
            },
          };
        }
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32602, message: `Resource not found: ${uri}` },
        };
      }

      default:
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32601, message: `Method not found: ${req.method}` },
        };
    }
  }
}

