import * as http from 'node:http';
import * as crypto from 'node:crypto';
import { URL } from 'node:url';
import { AuditBuffer } from './buffer.js';
import { renderDashboardHtml } from './dashboard.js';
import { McpHandler, JsonRpcRequest } from './mcp.js';
import { ConsoleServerOptions, ConsoleAuditEvent } from './types.js';

export class ConsoleServer {
  private server: http.Server | null = null;
  private buffer: AuditBuffer;
  private mcpHandler: McpHandler;
  private token: string;
  private host = '127.0.0.1' as const;
  private port: number;
  private readonly requestedPort: number;

  constructor(options: ConsoleServerOptions = {}) {
    if (options.host && options.host !== '127.0.0.1') {
      throw new Error(`Security violation: TraceCloak Console must bind strictly to 127.0.0.1, got: ${options.host}`);
    }

    this.requestedPort = options.port ?? 0; // 0 chooses an available ephemeral port
    this.port = this.requestedPort;
    this.token = options.token ?? crypto.randomBytes(32).toString('hex');
    this.buffer = new AuditBuffer(options.maxBufferedEvents ?? 1000);
    this.mcpHandler = new McpHandler(this.buffer);
  }

  public getToken(): string {
    return this.token;
  }

  public getBuffer(): AuditBuffer {
    return this.buffer;
  }

  public async start(): Promise<{ port: number; host: string; token: string; url: string }> {
    if (this.server && this.server.listening) {
      return {
        port: this.port,
        host: this.host,
        token: this.token,
        url: `http://${this.host}:${this.port}/?token=${this.token}`,
      };
    }

    return new Promise((resolve, reject) => {
      const server = http.createServer((req, res) => {
        this.handleHttpRequest(req, res);
      });
      this.server = server;

      server.on('error', (err) => {
        if (this.server === server) {
          this.server = null;
        }
        reject(err);
      });

      server.listen(this.port, this.host, () => {
        const address = server.address();
        if (address && typeof address === 'object') {
          this.port = address.port;
        }

        const url = `http://${this.host}:${this.port}/?token=${this.token}`;
        resolve({
          port: this.port,
          host: this.host,
          token: this.token,
          url,
        });
      });
    });
  }

  public async stop(): Promise<void> {
    return new Promise((resolve) => {
      if (this.server) {
        this.server.close(() => {
          this.server = null;
          this.port = this.requestedPort;
          resolve();
        });
      } else {
        this.port = this.requestedPort;
        resolve();
      }
    });
  }

  private handleHttpRequest(req: http.IncomingMessage, res: http.ServerResponse): void {
    const parsedUrl = new URL(req.url || '/', `http://${this.host}:${this.port}`);

    // CORS headers for local tools
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    // Authentication verification: require per-session token
    const authHeader = req.headers['authorization'];
    const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const queryToken = parsedUrl.searchParams.get('token');
    const providedToken = bearerToken || queryToken;

    if (!providedToken || providedToken !== this.token) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          error: 'Unauthorized',
          message: 'Valid per-session TraceCloak authentication token required.',
        })
      );
      return;
    }

    const pathname = parsedUrl.pathname;

    // Route: Dashboard HTML
    if (req.method === 'GET' && (pathname === '/' || pathname === '/dashboard')) {
      const html = renderDashboardHtml(this.token, this.port);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }

    // Route: Query Logs (REST)
    if (req.method === 'GET' && pathname === '/api/logs') {
      const category = parsedUrl.searchParams.get('category') || undefined;
      const severity = parsedUrl.searchParams.get('severity') || undefined;
      const confidence = parsedUrl.searchParams.get('confidence') || undefined;
      const search = parsedUrl.searchParams.get('search') || undefined;
      const limitParam = parsedUrl.searchParams.get('limit');
      const limit = limitParam ? parseInt(limitParam, 10) : undefined;

      const logs = this.buffer.query({ category, severity, confidence, search, limit });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ logs }));
      return;
    }

    // Route: Audit Stats (REST)
    if (req.method === 'GET' && pathname === '/api/stats') {
      const stats = this.buffer.getStats();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(stats));
      return;
    }

    // Route: Ingest Event (REST)
    if (req.method === 'POST' && pathname === '/api/events') {
      this.readJsonBody(req, (err, body) => {
        if (err || !body) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Invalid JSON body' }));
          return;
        }

        const event = this.buffer.add(body);
        res.writeHead(201, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'created', event }));
      });
      return;
    }

    // Route: MCP Server (JSON-RPC 2.0)
    if (req.method === 'POST' && pathname === '/mcp') {
      this.readJsonBody(req, (err, body: JsonRpcRequest) => {
        if (err || !body || body.jsonrpc !== '2.0') {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              jsonrpc: '2.0',
              id: null,
              error: { code: -32600, message: 'Invalid JSON-RPC 2.0 request' },
            })
          );
          return;
        }

        const rpcResponse = this.mcpHandler.handleRequest(body);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(rpcResponse));
      });
      return;
    }

    // 404 Not Found
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Endpoint not found' }));
  }

  private readJsonBody(req: http.IncomingMessage, callback: (err: Error | null, data?: any) => void): void {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk.toString('utf-8');
      if (raw.length > 1e6) {
        // Guard against massive payloads (>1MB)
        req.destroy();
      }
    });

    req.on('end', () => {
      try {
        const parsed = JSON.parse(raw);
        callback(null, parsed);
      } catch (err: any) {
        callback(err);
      }
    });

    req.on('error', (err) => callback(err));
  }
}

