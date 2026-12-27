/**
 * Shannon Entropy calculation and high-entropy secret detection.
 * Grounded in Yelp detect-secrets heuristics and information theory.
 */

/**
 * Calculates Shannon entropy in bits per character.
 * H(X) = - sum(P(x) * log2(P(x)))
 */
export function calculateShannonEntropy(str: string): number {
  if (!str || str.length === 0) return 0;

  const frequencies = new Map<string, number>();
  for (let i = 0; i < str.length; i++) {
    const char = str[i];
    frequencies.set(char, (frequencies.get(char) || 0) + 1);
  }

  let entropy = 0;
  const len = str.length;
  for (const count of frequencies.values()) {
    const p = count / len;
    entropy -= p * Math.log2(p);
  }

  return entropy;
}

/**
 * Checks if a candidate string is primarily hex characters.
 */
export function isHexString(str: string): boolean {
  return /^[0-9a-fA-F]+$/.test(str);
}

/**
 * Checks if a candidate string is primarily base64 characters.
 */
export function isBase64String(str: string): boolean {
  return /^[0-9a-zA-Z+/=_-]+$/.test(str);
}

// A passphrase looks like a name, so names are only trusted away from these keys.
const SECRET_KEY_CONTEXT =
  /(?:secret|api[_-]?key|token|auth|password|pwd|credential|private[_-]?key)["']?\s*[:=]/i;

/**
 * Checks for names made of words joined by `-` or `_`, such as
 * `TraceCloak-Agent-Build-Brief` or `User_Profile_Card`. A digit in any part
 * makes it a candidate secret again.
 */
export function isWordJoinedIdentifier(token: string): boolean {
  const parts = token.split(/[-_]/);
  return parts.length >= 2 && parts.every((p) => /^(?:[A-Z][a-z]+|[a-z]+|[A-Z]{2,})(?:[A-Z][a-z]+)*$/.test(p));
}

/**
 * Determines whether a string qualifies as high entropy.
 * Default thresholds:
 * - Hex: >= 3.5 bits/char (length >= 32)
 * - Base64/Alphanumeric: >= 4.1 bits/char (length >= 20)
 */
export function isHighEntropyToken(
  token: string,
  threshold?: number,
  minLength = 20,
  contextPrefix = ''
): boolean {
  if (token.length < minLength) return false;

  // Filter out obvious code keywords, URLs, UUIDs, CLI flags, or repeated patterns
  if (/^[0-9]+$/.test(token)) return false; // purely numeric
  if (/^[a-zA-Z]+$/.test(token) && token.toLowerCase() === token) return false; // simple lowercase words
  if (/^[a-z]{2,}(?:[A-Z][a-z]+)+$/.test(token)) return false; // camelCase identifiers
  if (/^(?:[A-Z]{1,5}[a-z]+){2,}[A-Z]?$/.test(token)) return false; // PascalCase / class / plist identifiers
  if (/^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(token)) return false; // kebab-case identifiers / CLI flags
  if (/^[A-Z0-9]+(?:_[A-Z0-9]+)+$/.test(token)) return false; // UPPER_SNAKE_CASE constants
  if (isWordJoinedIdentifier(token) && !SECRET_KEY_CONTEXT.test(contextPrefix)) return false; // Pascal-Kebab / Pascal_Snake names
  if (!/^[^=]+={0,2}$/.test(token)) return false; // '=' is only valid as trailing Base64 padding
  if (/--$/.test(contextPrefix)) return false; // CLI --flag-name
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)) {
    return false; // UUIDs are not secrets by default
  }

  // Reject exact-length hex digests in isolation (40-char SHA-1, 64-char SHA-256, 32-char MD5, 128-char SHA-512)
  // per brief spec unless preceded by secret keywords (api_key=, secret=, token=, etc.)
  if (isHexString(token) && (token.length === 32 || token.length === 40 || token.length === 64 || token.length === 128)) {
    const hasSecretKeyword = /(?:secret|api[_-]?key|token|auth|password|pwd|credential|private[_-]?key)\s*[:=]/i.test(contextPrefix);
    if (!hasSecretKeyword) {
      return false;
    }
  }

  const entropy = calculateShannonEntropy(token);

  if (threshold !== undefined) {
    return entropy >= threshold;
  }

  if (isHexString(token)) {
    return token.length >= 32 && entropy >= 3.5;
  }

  if (isBase64String(token)) {
    return token.length >= 20 && entropy >= 4.1;
  }

  return false;
}

export interface EntropyTokenMatch {
  start: number;
  end: number;
  token: string;
  entropy: number;
}

/**
 * Scans text for high-entropy standalone tokens.
 */
export function scanHighEntropyTokens(
  text: string,
  options: { minLength?: number; threshold?: number } = {}
): EntropyTokenMatch[] {
  const minLength = options.minLength ?? 20;
  const threshold = options.threshold;
  const matches: EntropyTokenMatch[] = [];

  // Match sequences of non-whitespace alphanumeric/base64 chars
  // Do not greedily consume path slashes
  const tokenRegex = /\b[A-Za-z0-9_=-]{16,}\b/g;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(text)) !== null) {
    const rawMatch = match[0];
    const token = rawMatch.replace(/^[_=-]+|[_=-]+$/g, '');
    const startOffset = rawMatch.indexOf(token);
    const start = match.index + (startOffset >= 0 ? startOffset : 0);
    const end = start + token.length;

    // Check context prefix for false positives (e.g. data:image/ or sha256-/sha384-/sha512- SRI hashes)
    const contextPrefix = text.slice(Math.max(0, start - 100), start);
    if (/data:image\/[a-zA-Z+]+;base64,$/i.test(contextPrefix)) {
      continue;
    }
    if (
      /^(?:sha256|sha384|sha512)-/i.test(token) ||
      /(?:sha256|sha384|sha512)-[A-Za-z0-9+/=_-]*$/i.test(contextPrefix)
    ) {
      continue;
    }

    if (token.length >= minLength && isHighEntropyToken(token, threshold, minLength, contextPrefix)) {
      const entropy = calculateShannonEntropy(token);
      matches.push({
        start,
        end,
        token,
        entropy,
      });
    }
  }

  return matches;
}
