import { SecretRule } from './types.js';

export { DEFAULT_RULES } from './rules.generated.js';

export interface CompiledRule {
  rule: SecretRule;
  regex: RegExp;
}

export function compileRule(rule: SecretRule): CompiledRule {
  // Strip inline (?i) flag if present for JS RegExp compatibility
  let pattern = rule.regex;
  let flags = rule.flags || '';

  if (pattern.startsWith('(?i)')) {
    pattern = pattern.substring(4);
    if (!flags.includes('i')) {
      flags += 'i';
    }
  }

  // Ensure global flag for multi-match scanning
  if (!flags.includes('g')) {
    flags += 'g';
  }

  return {
    rule,
    regex: new RegExp(pattern, flags),
  };
}

