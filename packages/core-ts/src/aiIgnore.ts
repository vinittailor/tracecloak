import * as fs from 'node:fs';
import * as path from 'node:path';

export const AI_IGNORE_TARGETS = [
  '.cursorignore',
  '.aiignore',
  '.aiexclude',
  '.codeiumignore',
  '.copilotignore',
  '.claudeignore',
] as const;

export type AiIgnoreTarget = (typeof AI_IGNORE_TARGETS)[number];

export const CLAUDE_SETTINGS_FILE = '.claude/settings.json';

export const CLAUDE_DENY_RULES = [
  'Read(.env)',
  'Read(.env.*)',
  'Read(**/*.env)',
  'Read(**/key.properties)',
  'Read(**/local.properties)',
  'Read(**/google-services.json)',
  'Read(**/GoogleService-Info.plist)',
  'Read(**/*.keystore)',
  'Read(**/*.jks)',
  'Read(**/*.p12)',
  'Read(**/*.pem)',
  'Read(**/*.key)',
  'Edit(.env)',
  'Edit(.env.*)',
  'Write(.env)',
  'Write(.env.*)',
] as const;

export const DEFAULT_SECRET_PATTERNS = [
  '.env',
  '.env.*',
  '*.env',
  'local.properties',
  '*credentials*.json',
  '*secret*.json',
  'google-services.json',
  'GoogleService-Info.plist',
  'id_rsa',
  'id_ecdsa',
  'id_ed25519',
  '*.pem',
  '*.key',
  '*.p12',
  '*.keystore',
  '*.jks',
];

export interface SyncAiIgnoreResult {
  updatedTargets: string[];
  patternsApplied: string[];
  skippedTargets: string[];
}

const SECTION_HEADER = '# --- TraceCloak Managed AI-Ignore Rules (Auto-Generated) ---';
const SECTION_FOOTER = '# --- End TraceCloak Managed AI-Ignore Rules ---';

/**
 * Updates an ignore file content by inserting or replacing the TraceCloak managed block
 * while preserving user comments and manual rules.
 */
export function updateIgnoreContent(existingContent: string, patterns: string[]): string {
  const lines = existingContent.split(/\r?\n/);
  const preservedLines: string[] = [];
  let inManagedBlock = false;

  for (const line of lines) {
    if (line.trim() === SECTION_HEADER) {
      inManagedBlock = true;
      continue;
    }
    if (line.trim() === SECTION_FOOTER) {
      inManagedBlock = false;
      continue;
    }
    if (!inManagedBlock) {
      preservedLines.push(line);
    }
  }

  // Find patterns not already covered in preserved lines
  const existingPatterns = new Set(
    preservedLines.map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
  );

  const missingPatterns = patterns.filter((p) => !existingPatterns.has(p));

  // Build clean managed block
  const managedBlock = [
    SECTION_HEADER,
    '# Keeps secret-bearing files out of AI coding assistant context (Cursor, Gemini, Copilot, Claude)',
    ...missingPatterns,
    SECTION_FOOTER,
  ].join('\n');

  let baseContent = preservedLines.join('\n').trim();
  if (baseContent.length > 0) {
    return `${baseContent}\n\n${managedBlock}\n`;
  }
  return `${managedBlock}\n`;
}

export function mergeClaudeSettingsContent(
  existingContent: string | null,
  denyRules: readonly string[] = CLAUDE_DENY_RULES
): string | null {
  let doc: Record<string, unknown>;
  if (!existingContent || existingContent.trim().length === 0) {
    doc = {};
  } else {
    try {
      const parsed = JSON.parse(existingContent);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return null;
      }
      doc = { ...(parsed as Record<string, unknown>) };
    } catch {
      return null;
    }
  }

  const rawPerms = doc.permissions;
  const perms: Record<string, unknown> =
    rawPerms && typeof rawPerms === 'object' && !Array.isArray(rawPerms)
      ? { ...(rawPerms as Record<string, unknown>) }
      : {};
  const deny = Array.isArray(perms.deny) ? [...perms.deny] : [];

  let changed = !existingContent || existingContent.trim().length === 0;
  for (const rule of denyRules) {
    if (!deny.includes(rule)) {
      deny.push(rule);
      changed = true;
    }
  }

  if (!changed) return null;

  perms.deny = deny;
  doc.permissions = perms;
  return `${JSON.stringify(doc, null, 2)}\n`;
}

/**
 * Synchronizes AI ignore configurations across all supported formats
 * (.cursorignore, .aiignore, .aiexclude, .codeiumignore, .copilotignore,
 * .claudeignore, and .claude/settings.json).
 */
export async function syncAiIgnoreFiles(
  workspaceRoot: string,
  options: {
    patterns?: string[];
    targets?: readonly string[];
    includeClaudeSettings?: boolean;
  } = {}
): Promise<SyncAiIgnoreResult> {
  const patterns = options.patterns ?? DEFAULT_SECRET_PATTERNS;
  const targets = options.targets ?? AI_IGNORE_TARGETS;
  const includeClaudeSettings = options.includeClaudeSettings ?? true;

  const result: SyncAiIgnoreResult = {
    updatedTargets: [],
    patternsApplied: patterns,
    skippedTargets: [],
  };

  for (const targetName of targets) {
    const targetPath = path.join(workspaceRoot, targetName);
    try {
      let existingContent = '';
      if (fs.existsSync(targetPath)) {
        existingContent = await fs.promises.readFile(targetPath, 'utf-8');
      }

      const updated = updateIgnoreContent(existingContent, patterns);

      // Only write if there's an actual change
      if (updated !== existingContent) {
        await fs.promises.writeFile(targetPath, updated, 'utf-8');
        result.updatedTargets.push(targetName);
      } else {
        result.skippedTargets.push(targetName);
      }
    } catch {
      // Skip if file system error
    }
  }

  if (includeClaudeSettings) {
    const settingsPath = path.join(workspaceRoot, CLAUDE_SETTINGS_FILE);
    try {
      const existing = fs.existsSync(settingsPath)
        ? await fs.promises.readFile(settingsPath, 'utf-8')
        : null;
      const next = mergeClaudeSettingsContent(existing);
      if (next !== null) {
        await fs.promises.mkdir(path.dirname(settingsPath), { recursive: true });
        await fs.promises.writeFile(settingsPath, next, 'utf-8');
        result.updatedTargets.push(CLAUDE_SETTINGS_FILE);
      } else {
        result.skippedTargets.push(CLAUDE_SETTINGS_FILE);
      }
    } catch {
      // Skip if file system error
    }
  }

  return result;
}

