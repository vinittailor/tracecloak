import { Confidence, Severity, SecretRule } from './types.js';
import { DEFAULT_RULES, compileRule, CompiledRule } from './rules.js';
import { scanHighEntropyTokens } from './entropy.js';
import { partialMask } from './masker.js';

export interface AuditDiagnostic {
  ruleId: string;
  ruleName: string;
  category: string;
  severity: Severity;
  confidence: Confidence;
  cwe: string;
  line: number; // 0-based
  character: number; // 0-based
  length: number;
  preview: string;
  variableName: string;
  suggestedEnvKey: string;
  raw: string; // Transient in-memory reference during audit pass only
}

// Stripe test keys are masked in logs, but placeholders such as
// `sk_test_yourkeyhere` are common in code and must not block a commit.
const AUDIT_RULES = DEFAULT_RULES.filter((r) => !r.logOnly && r.id !== 'stripe-test-key');

export interface AuditScanOptions {
  rules?: SecretRule[];
  allowlist?: string[];
  checkEntropy?: boolean;
  entropyThreshold?: number;
}

/**
 * Extracts variable or property name from a line of code containing a secret.
 */
export function extractVariableName(lineText: string): string {
  // Check variable declarations: const myKey = ... or String apiSecret = ... or val token = ...
  const declMatch = /(?:const|let|var|final|String|val|def)\s+([A-Za-z0-9_$]+)\s*[:=]/i.exec(lineText);
  if (declMatch && declMatch[1]) {
    return declMatch[1];
  }
  // Check object property or map key: apiKey: "...", "apiKey": "...", 'apiKey': "..."
  const propMatch = /["']?([A-Za-z0-9_$-]+)["']?\s*[:=]/i.exec(lineText);
  if (propMatch && propMatch[1]) {
    return propMatch[1];
  }
  return 'secret';
}

/**
 * Computes a suggested environment variable name from a matched rule and context.
 */
export function generateSuggestedEnvKey(ruleId: string, lineText: string): string {
  const varName = extractVariableName(lineText);
  if (varName && varName !== 'secret') {
    return varName.replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase();
  }

  // Fallback to ruleId to UPPER_SNAKE_CASE
  return ruleId.replace(/[^A-Za-z0-9]+/g, '_').toUpperCase();
}

/**
 * Scans text content for hardcoded secrets, returning structured audit diagnostics.
 * Conforms to CWE-798 standards.
 */
export function scanTextForSecrets(
  text: string,
  filename = '',
  options: AuditScanOptions = {}
): AuditDiagnostic[] {
  if (!text) return [];

  // Ignore files that are meant to hold secrets, IDE metadata, or build artifacts
  const lowerFile = filename.toLowerCase();
  const baseName = lowerFile.split(/[\\/]/).pop() ?? lowerFile;
  if (
    /(?:^|[\\/])(?:\.idea|\.vscode|\.vs|\.fleet|xcshareddata|xcuserdata)(?:[\\/]|$)/.test(lowerFile) ||
    /(?:^|[\\/])[^\\/]+\.(?:xcworkspace|xcodeproj)(?:[\\/]|$)/.test(lowerFile) ||
    baseName === '.env' ||
    baseName.startsWith('.env.') ||
    baseName === 'local.properties' ||
    baseName === 'pnpm-lock.yaml' ||
    baseName === 'package-lock.json' ||
    baseName === 'npm-shrinkwrap.json' ||
    baseName === 'composer.lock' ||
    baseName === 'cargo.lock' ||
    baseName === 'poetry.lock' ||
    baseName === 'pipfile.lock' ||
    lowerFile.endsWith('.min.js') ||
    lowerFile.endsWith('.min.css') ||
    lowerFile.endsWith('.map') ||
    lowerFile.endsWith('.lock')
  ) {
    return [];
  }

  const allowlistSet = new Set(options.allowlist?.map((s) => s.trim().toLowerCase()) ?? []);
  const lines = text.split(/\r?\n/);
  const diagnostics: AuditDiagnostic[] = [];

  const rulesToUse = options.rules ?? AUDIT_RULES;
  const compiled = rulesToUse.map(compileRule);

  // Line-by-line scanning to track line and character indices accurately
  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const line = lines[lineIdx];

    // Inline ignore comment check: // tracecloak-ignore, # tracecloak-ignore, /* tracecloak-ignore */
    if (/(?<!:)(?:\/\/|#|\/\*)\s*tracecloak-ignore\b/i.test(line)) {
      continue;
    }

    // 1. Check compiled pattern rules
    for (const { rule, regex } of compiled) {
      regex.lastIndex = 0;
      let match: RegExpExecArray | null;

      while ((match = regex.exec(line)) !== null) {
        if (match[0].length === 0) {
          regex.lastIndex++;
          continue;
        }

        let charIdx = match.index;
        let secretVal = match[0];

        // If rule has capture group 1 (e.g. inside quotes), point to the secret value
        if (match[1] !== undefined) {
          const groupOffset = match[0].lastIndexOf(match[1]);
          if (groupOffset !== -1) {
            charIdx += groupOffset;
            secretVal = match[1];
          }
        }

        // Check allowlist
        if (allowlistSet.has(secretVal.toLowerCase())) {
          continue;
        }

        const preview = partialMask(secretVal, { prefix: rule.prefix });
        const variableName = extractVariableName(line);
        const suggestedEnvKey = generateSuggestedEnvKey(rule.id, line);

        diagnostics.push({
          ruleId: rule.id,
          ruleName: rule.name,
          category: rule.category,
          severity: rule.severity,
          confidence: rule.confidence,
          cwe: rule.cwe,
          line: lineIdx,
          character: charIdx,
          length: secretVal.length,
          preview,
          variableName,
          suggestedEnvKey,
          raw: secretVal,
        });
      }
    }

    // 2. Check Shannon entropy if enabled (default true)
    if (options.checkEntropy !== false) {
      const entropyMatches = scanHighEntropyTokens(line, {
        threshold: options.entropyThreshold,
      });

      for (const em of entropyMatches) {
        if (allowlistSet.has(em.token.toLowerCase())) {
          continue;
        }

        // Avoid duplicate diagnostic if already covered by confirmed pattern on same span
        const alreadyCovered = diagnostics.some(
          (d) =>
            d.line === lineIdx &&
            Math.max(d.character, em.start) < Math.min(d.character + d.length, em.end)
        );

        if (!alreadyCovered) {
          diagnostics.push({
            ruleId: 'high-entropy-secret',
            ruleName: 'Potential High-Entropy Hardcoded Secret',
            category: 'entropy',
            severity: 'medium',
            confidence: 'entropy',
            cwe: 'CWE-798',
            line: lineIdx,
            character: em.start,
            length: em.token.length,
            preview: partialMask(em.token),
            variableName: extractVariableName(line),
            suggestedEnvKey: generateSuggestedEnvKey('secret_token', line),
            raw: em.token,
          });
        }
      }
    }
  }

  return diagnostics;
}

