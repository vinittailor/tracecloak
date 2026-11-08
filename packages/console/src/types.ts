export interface ConsoleAuditEvent {
  id: string;
  timestamp: number;
  category: string;
  ruleName: string;
  ruleId: string;
  cwe: string;
  severity: string;
  confidence: string;
  preview: string; // Masked preview only (Zero custody)
  maskedLength: number;
  source: string; // 'debug-console' | 'static-audit' | 'git-history' | 'power-package'
}

export interface ConsoleServerOptions {
  port?: number;
  host?: '127.0.0.1'; // Strictly 127.0.0.1
  token?: string;
  maxBufferedEvents?: number;
}

export interface LogFilterOptions {
  category?: string;
  severity?: string;
  confidence?: string;
  search?: string;
  limit?: number;
}

export interface AuditStats {
  total: number;
  byCategory: Record<string, number>;
  bySeverity: Record<string, number>;
  byConfidence: Record<string, number>;
}

