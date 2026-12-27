import {
  MaskMode,
  RedactionEngineOptions,
  RedactionEvent,
  RedactionResult,
  SecretRule,
} from './types.js';
import { DEFAULT_RULES, CompiledRule, compileRule } from './rules.js';
import { partialMask, fullMask } from './masker.js';
import { scanHighEntropyTokens } from './entropy.js';

interface InternalMatch {
  start: number;
  end: number;
  raw: string; // Transient in-memory reference during single pass ONLY
  ruleId: string;
  ruleName: string;
  category: string;
  severity: 'high' | 'medium' | 'low';
  confidence: 'confirmed' | 'heuristic' | 'entropy';
  cwe: string;
  prefix?: string;
}

export class RedactionEngine {
  private currentMode: MaskMode;
  private compiledRules: CompiledRule[] = [];
  private exactMatches: Set<string> = new Set();
  private sensitiveKeys: Set<string> = new Set();
  private sensitiveKeysRegex: RegExp | null = null;
  private entropyThreshold?: number;
  private minEntropyLength: number;
  private onRedactCallback?: (event: RedactionEvent) => void;

  constructor(options: RedactionEngineOptions = {}) {
    this.currentMode = options.defaultMode ?? 'partial';
    this.entropyThreshold = options.entropyThreshold;
    this.minEntropyLength = options.minEntropyLength ?? 20;
    this.onRedactCallback = options.onRedact;

    const rulesToLoad = options.rules ?? DEFAULT_RULES;
    for (const rule of rulesToLoad) {
      this.compiledRules.push(compileRule(rule));
    }

    if (options.exactMatches) {
      this.addExactMatches(options.exactMatches);
    }

    if (options.sensitiveKeys) {
      this.addSensitiveKeys(options.sensitiveKeys);
    }
  }

  public getMode(): MaskMode {
    return this.currentMode;
  }

  public setMode(mode: MaskMode): void {
    this.currentMode = mode;
  }

  /**
   * 3-state toggle: off -> partial -> full -> off
   */
  public cycleMode(): MaskMode {
    switch (this.currentMode) {
      case 'off':
        this.currentMode = 'partial';
        break;
      case 'partial':
        this.currentMode = 'full';
        break;
      case 'full':
        this.currentMode = 'off';
        break;
    }
    return this.currentMode;
  }

  public addExactMatches(secrets: string[]): void {
    for (const secret of secrets) {
      if (secret && secret.trim().length >= 4) {
        this.exactMatches.add(secret.trim());
      }
    }
  }

  public removeExactMatches(secrets: string[]): void {
    for (const secret of secrets) {
      this.exactMatches.delete(secret.trim());
    }
  }

  public clearExactMatches(): void {
    this.exactMatches.clear();
  }

  public getExactMatchesCount(): number {
    return this.exactMatches.size;
  }

  public addCustomRule(rule: SecretRule): void {
    this.compiledRules.push(compileRule(rule));
  }

  public addSensitiveKeys(keys: string[]): void {
    let changed = false;
    for (const key of keys) {
      const normalized = key.trim().toLowerCase();
      if (normalized.length > 0 && !this.sensitiveKeys.has(normalized)) {
        this.sensitiveKeys.add(normalized);
        changed = true;
      }
    }
    if (changed) this.sensitiveKeysRegex = null;
  }

  public setSensitiveKeys(keys: string[]): void {
    this.sensitiveKeys.clear();
    this.sensitiveKeysRegex = null;
    this.addSensitiveKeys(keys);
  }

  public clearSensitiveKeys(): void {
    this.sensitiveKeys.clear();
    this.sensitiveKeysRegex = null;
  }

  private getSensitiveKeysRegex(): RegExp | null {
    if (this.sensitiveKeys.size === 0) return null;
    if (!this.sensitiveKeysRegex) {
      const escaped = Array.from(this.sensitiveKeys)
        .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('|');
      this.sensitiveKeysRegex = new RegExp(
        `(?:["']?(?:${escaped})["']?\\s*[:=]\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"',;&}\\])]+)))`,
        'gi'
      );
    }
    return this.sensitiveKeysRegex;
  }

  /**
   * Primary redaction pass.
   * Pure text in, redacted text + metadata out.
   * Zero custody: raw secrets are never cached or stored after this function returns.
   */
  public redact(text: string, options: { mode?: MaskMode } = {}): RedactionResult {
    const startTime = performance.now();
    const effectiveMode = options.mode ?? this.currentMode;

    if (!text || effectiveMode === 'off') {
      return {
        text,
        redactedCount: 0,
        events: [],
        mode: effectiveMode,
        durationMs: performance.now() - startTime,
      };
    }

    const matches: InternalMatch[] = [];

    // 1. Exact matches (from .env or user-marked secrets)
    for (const secret of this.exactMatches) {
      let searchIdx = 0;
      while ((searchIdx = text.indexOf(secret, searchIdx)) !== -1) {
        matches.push({
          start: searchIdx,
          end: searchIdx + secret.length,
          raw: secret,
          ruleId: 'exact-match',
          ruleName: 'Exact Environment / Marked Secret',
          category: 'exact',
          severity: 'high',
          confidence: 'confirmed',
          cwe: 'CWE-798',
        });
        searchIdx += secret.length;
      }
    }

    // 2. Pattern rules
    for (const { rule, regex } of this.compiledRules) {
      regex.lastIndex = 0;
      let match: RegExpExecArray | null;

      while ((match = regex.exec(text)) !== null) {
        if (match[0].length === 0) {
          regex.lastIndex++;
          continue;
        }

        // If capture group 1 exists, redact only the secret value within the pattern
        let matchStart = match.index;
        let matchRaw = match[0];

        if (match[1] !== undefined) {
          // The value comes last: in `admin:admin@` the first hit is the username
          const groupIdx = match[0].lastIndexOf(match[1]);
          if (groupIdx !== -1) {
            matchStart = match.index + groupIdx;
            matchRaw = match[1];
          }
        }

        matches.push({
          start: matchStart,
          end: matchStart + matchRaw.length,
          raw: matchRaw,
          ruleId: rule.id,
          ruleName: rule.name,
          category: rule.category,
          severity: rule.severity,
          confidence: rule.confidence,
          cwe: rule.cwe,
          prefix: rule.prefix,
        });
      }
    }

    // 2.5 Custom sensitiveKeys assignments (e.g. "xyz_key": "keyss here")
    const customKeysRegex = this.getSensitiveKeysRegex();
    if (customKeysRegex) {
      customKeysRegex.lastIndex = 0;
      let keyMatch: RegExpExecArray | null;
      while ((keyMatch = customKeysRegex.exec(text)) !== null) {
        if (keyMatch[0].length === 0) {
          customKeysRegex.lastIndex++;
          continue;
        }
        const value = keyMatch[1] ?? keyMatch[2] ?? keyMatch[3];
        if (!value) continue;
        const offset = keyMatch[0].lastIndexOf(value);
        if (offset === -1) continue;
        const start = keyMatch.index + offset;
        matches.push({
          start,
          end: start + value.length,
          raw: value,
          ruleId: 'custom-sensitive-key',
          ruleName: 'Custom Sensitive Key',
          category: 'key',
          severity: 'high',
          confidence: 'confirmed',
          cwe: 'CWE-532',
        });
      }
    }

    // 3. Shannon entropy fallback
    const entropyMatches = scanHighEntropyTokens(text, {
      minLength: this.minEntropyLength,
      threshold: this.entropyThreshold,
    });

    for (const em of entropyMatches) {
      matches.push({
        start: em.start,
        end: em.end,
        raw: em.token,
        ruleId: 'high-entropy-token',
        ruleName: 'High Shannon Entropy Secret',
        category: 'entropy',
        severity: 'medium',
        confidence: 'entropy',
        cwe: 'CWE-798',
      });
    }

    // Deduplicate and resolve overlapping ranges
    // Higher confidence rules (confirmed > heuristic > entropy) claim their ranges first,
    // followed by longer match length.
    const confWeight = { confirmed: 3, heuristic: 2, entropy: 1 };
    const candidates = [...matches].sort((a, b) => {
      const weightDiff = confWeight[b.confidence] - confWeight[a.confidence];
      if (weightDiff !== 0) return weightDiff;
      const lenA = a.end - a.start;
      const lenB = b.end - b.start;
      if (lenB !== lenA) return lenB - lenA;
      return a.start - b.start;
    });

    const nonOverlapping: InternalMatch[] = [];
    for (const cand of candidates) {
      const overlaps = nonOverlapping.some(
        (existing) => Math.max(cand.start, existing.start) < Math.min(cand.end, existing.end)
      );
      if (!overlaps) {
        nonOverlapping.push(cand);
      }
    }

    // Sort surviving matches strictly by start index for sequential stream replacement
    nonOverlapping.sort((a, b) => a.start - b.start);

    // Apply redaction string replacements
    let outputText = '';
    let currentPos = 0;
    const events: RedactionEvent[] = [];
    const timestamp = Date.now();

    for (const match of nonOverlapping) {
      outputText += text.slice(currentPos, match.start);

      const masked =
        effectiveMode === 'full'
          ? fullMask(match.raw)
          : partialMask(match.raw, { prefix: match.prefix });

      outputText += masked;
      currentPos = match.end;

      const event: RedactionEvent = {
        ruleId: match.ruleId,
        ruleName: match.ruleName,
        category: match.category,
        severity: match.severity,
        confidence: match.confidence,
        cwe: match.cwe,
        start: match.start,
        end: match.end,
        maskedLength: masked.length,
        preview: masked,
        timestamp,
      };

      events.push(event);

      if (this.onRedactCallback) {
        this.onRedactCallback(event);
      }
    }

    outputText += text.slice(currentPos);

    return {
      text: outputText,
      redactedCount: events.length,
      events,
      mode: effectiveMode,
      durationMs: performance.now() - startTime,
    };
  }
}
