import * as fs from 'node:fs';
import * as path from 'node:path';

/**
 * Extracts secret values from configuration file text content.
 * Does not store or persist values; returns string tokens for engine exact-matching.
 */
export function parseSecretValuesFromContent(content: string, filename: string): string[] {
  const values: string[] = [];
  const baseName = path.basename(filename).toLowerCase();

  if (baseName.startsWith('.env') || baseName.endsWith('.properties')) {
    // Key-value pairs: KEY=value
    const lines = content.split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;

      const eqIdx = trimmed.indexOf('=');
      if (eqIdx !== -1) {
        let val = trimmed.slice(eqIdx + 1).trim();
        // Remove surrounding quotes
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1).trim();
        }
        if (val.length >= 4) {
          values.push(val);
        }
      }
    }
  } else if (baseName.endsWith('.json')) {
    // Look for api_key, client_secret, private_key in JSON
    try {
      const parsed = JSON.parse(content);
      extractJsonSecretValues(parsed, values);
    } catch {
      // If malformed, fallback to regex string extraction
      const matches = content.matchAll(/"(?:api_key|current_key|client_secret|token|key)":\s*"([^"]{4,})"/gi);
      for (const m of matches) {
        if (m[1]) values.push(m[1]);
      }
    }
  } else if (baseName.endsWith('.plist')) {
    // Match <key>API_KEY</key><string>VALUE</string>
    const matches = content.matchAll(/<key>[^<]*(?:key|secret|token)[^<]*<\/key>\s*<string>([^<]{4,})<\/string>/gi);
    for (const m of matches) {
      if (m[1]) values.push(m[1]);
    }
  }

  return values;
}

function extractJsonSecretValues(obj: unknown, results: string[]): void {
  if (!obj || typeof obj !== 'object') return;

  if (Array.isArray(obj)) {
    for (const item of obj) {
      extractJsonSecretValues(item, results);
    }
    return;
  }

  const record = obj as Record<string, unknown>;
  for (const [k, v] of Object.entries(record)) {
    const keyLower = k.toLowerCase();
    if (typeof v === 'string') {
      if (
        (keyLower.includes('key') || keyLower.includes('secret') || keyLower.includes('token')) &&
        v.length >= 4
      ) {
        results.push(v);
      }
    } else if (typeof v === 'object' && v !== null) {
      extractJsonSecretValues(v, results);
    }
  }
}

const CANDIDATE_ENV_FILES = [
  '.env',
  '.env.local',
  '.env.development',
  '.env.production',
  '.env.test',
  'local.properties',
  'Info.plist',
  'GoogleService-Info.plist',
  'google-services.json',
];

/**
 * Discovers and extracts secret values from known environment files in workspace root.
 */
export async function scanWorkspaceEnvFiles(rootPath: string): Promise<string[]> {
  const discoveredSecrets: string[] = [];

  for (const file of CANDIDATE_ENV_FILES) {
    const filePath = path.join(rootPath, file);
    try {
      if (fs.existsSync(filePath)) {
        const content = await fs.promises.readFile(filePath, 'utf-8');
        const vals = parseSecretValuesFromContent(content, file);
        discoveredSecrets.push(...vals);
      }
    } catch {
      // Ignore unreadable or locked files
    }
  }

  return discoveredSecrets;
}

