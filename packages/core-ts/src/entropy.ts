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

/**
 * Determines whether a string qualifies as high entropy.
 * Default thresholds:
 * - Hex: >= 3.2 bits/char (length >= 32)
 * - Base64/Alphanumeric: >= 4.2 bits/char (length >= 20)
 */
export function isHighEntropyToken(
  token: string,
  threshold?: number,
  minLength = 20
): boolean {
  if (token.length < minLength) return false;

  // Filter out obvious code keywords, URLs, UUIDs, or repeated patterns
  if (/^[0-9]+$/.test(token)) return false; // purely numeric
  if (/^[a-zA-Z]+$/.test(token) && token.toLowerCase() === token) return false; // simple lowercase words
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)) {
    return false; // UUIDs are not secrets by default
  }

  const entropy = calculateShannonEntropy(token);

  if (threshold !== undefined) {
    return entropy >= threshold;
  }

  if (isHexString(token)) {
    return token.length >= 32 && entropy >= 3.2;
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

    if (token.length >= minLength && isHighEntropyToken(token, threshold, minLength)) {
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
