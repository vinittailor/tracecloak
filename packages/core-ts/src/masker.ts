/**
 * Masking algorithms: Partial (preview) and Full (shape-preserving).
 */

export interface MaskOptions {
  preserveStart?: number;
  preserveEnd?: number;
  prefix?: string;
}

/**
 * Partial mask: keeps identifiable prefix and last few characters for disambiguation.
 * Example: `sk_live_EXAMPLEkey1239fQ2` -> `sk_live_****9fQ2`
 */
export function partialMask(secret: string, options: MaskOptions = {}): string {
  if (!secret) return '';
  if (secret.length <= 6) {
    return '****';
  }

  // Handle known prefixes (e.g. sk_live_, ghp_, xoxb-)
  let prefix = options.prefix;
  if (!prefix) {
    const knownPrefixMatch = /^(sk_live_|rk_live_|pk_live_|ghp_|gho_|github_pat_|xoxb-|xoxp-|AKIA|ASIA)/.exec(secret);
    if (knownPrefixMatch) {
      prefix = knownPrefixMatch[0];
    }
  }

  if (prefix && secret.startsWith(prefix)) {
    const remaining = secret.slice(prefix.length);
    if (remaining.length <= 6) {
      return `${prefix}****`;
    }
    const suffixLen = options.preserveEnd ?? 4;
    const suffix = remaining.slice(-suffixLen);
    return `${prefix}****${suffix}`;
  }

  // Default partial mask: preserve start (4 chars) and end (4 chars)
  const startLen = options.preserveStart ?? 4;
  const endLen = options.preserveEnd ?? 4;

  if (secret.length <= startLen + endLen + 2) {
    return `${secret.slice(0, 2)}****${secret.slice(-2)}`;
  }

  return `${secret.slice(0, startLen)}****${secret.slice(-endLen)}`;
}

/**
 * Full shape-preserving mask:
 * Letters and digits replaced by class placeholders ('a'/'0'), separators kept.
 * Guarantees zero character overlap for all secret payload characters.
 * Example: `sk_live_EXAMPLEkey1239fQ2` -> `aa_aaaa_aabaaaaaaa0000aa0`
 */
export function fullMask(secret: string): string {
  if (!secret) return '';

  let result = '';
  for (let i = 0; i < secret.length; i++) {
    const ch = secret[i];
    if (/[a-zA-Z]/.test(ch)) {
      // Replace with 'a'. If original char was 'a' or 'A', use 'b' to guarantee 0% overlap
      result += (ch === 'a' || ch === 'A') ? 'b' : 'a';
    } else if (/[0-9]/.test(ch)) {
      // Replace with '0'. If original char was '0', use '1' to guarantee 0% overlap
      result += (ch === '0') ? '1' : '0';
    } else {
      // Retain separators/structural characters: _, -, :, /, ., @, =, ', ", \n, \s, etc.
      result += ch;
    }
  }

  return result;
}

/**
 * Asserts whether fullMask achieved zero character-level overlap for all alphanumeric characters.
 */
export function verifyZeroCharacterOverlap(raw: string, masked: string): boolean {
  if (raw.length !== masked.length) return false;
  for (let i = 0; i < raw.length; i++) {
    const r = raw[i];
    const m = masked[i];
    if (/[a-zA-Z0-9]/.test(r)) {
      if (r.toLowerCase() === m.toLowerCase()) {
        return false; // Alphanumeric character survived or overlapped!
      }
    }
  }
  return true;
}

