import * as fs from 'node:fs';
import * as path from 'node:path';

export const AI_IGNORE_TARGETS = [
  '.cursorignore',
  '.aiexclude',
  '.copilotignore',
  '.claudeignore',
] as const;

export type AiIgnoreTarget = (typeof AI_IGNORE_TARGETS)[number];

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

const SECTION_HEADER = '# --- VibeShield Managed AI-Ignore Rules (Auto-Generated) ---';
const SECTION_FOOTER = '# --- End VibeShield Managed AI-Ignore Rules ---';

/**
 * Updates an ignore file content by inserting or replacing the VibeShield managed block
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

/**
 * Synchronizes AI ignore configurations across all supported formats (.cursorignore, .aiexclude, etc.)
 */
export async function syncAiIgnoreFiles(
  workspaceRoot: string,
  options: {
    patterns?: string[];
    targets?: readonly string[];
  } = {}
): Promise<SyncAiIgnoreResult> {
  const patterns = options.patterns ?? DEFAULT_SECRET_PATTERNS;
  const targets = options.targets ?? AI_IGNORE_TARGETS;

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

  return result;
}

