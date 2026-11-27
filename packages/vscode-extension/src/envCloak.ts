export interface EnvValueRange {
  line: number;
  startChar: number;
  endChar: number;
}

const ENV_FILE_PATTERN = /(?:^|[\\/])(?:\.env(?:\.[^\\/]+)?|local\.properties)$/i;

/**
 * Returns true if the given file path is a `.env*` or `local.properties` file
 * eligible for visual value cloaking.
 */
export function isCloakableEnvFile(fileName: string): boolean {
  return ENV_FILE_PATTERN.test(fileName);
}

/**
 * Finds the character ranges of secret values (after `=`) in `.env` or
 * `local.properties` files, skipping comments, blank lines, and empty values.
 */
export function findEnvValueRanges(text: string): EnvValueRange[] {
  const ranges: EnvValueRange[] = [];
  const lines = text.split(/\r?\n/);

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const line = lines[lineIdx];
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) {
      continue;
    }

    const key = line.slice(0, eqIdx).trim();
    if (!key) {
      continue;
    }

    const valueStart = eqIdx + 1;
    const rawValue = line.slice(valueStart);
    if (rawValue.trim().length === 0) {
      continue;
    }

    // Preserve leading whitespace after '=' if any, cloak the actual value
    const leadingSpaces = rawValue.length - rawValue.trimStart().length;
    const startChar = valueStart + leadingSpaces;
    const endChar = line.length;
    if (endChar > startChar) {
      ranges.push({ line: lineIdx, startChar, endChar });
    }
  }

  return ranges;
}
