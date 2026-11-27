#!/usr/bin/env node
import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { RedactionEngine } from './engine.js';
import { MaskMode } from './types.js';

export interface ParsedRunArgs {
  command: string;
  args: string[];
  mode: MaskMode;
  sensitiveKeys: string[];
  help?: boolean;
  error?: string;
}

const ENV_FILES = ['.env', '.env.local', '.env.development', 'local.properties'];

/**
 * Parses `tracecloak run [--mode=partial|full|off] [--keys=k1,k2] [--] <cmd> [args...]`.
 */
export function parseRunArgs(argv: string[]): ParsedRunArgs {
  let mode: MaskMode = 'partial';
  const sensitiveKeys: string[] = [];

  if (argv.length === 0 || argv[0] === '--help' || argv[0] === '-h') {
    return { command: '', args: [], mode, sensitiveKeys, help: true };
  }

  let idx = 0;
  if (argv[0] === 'run') {
    idx = 1;
  } else {
    return {
      command: '',
      args: [],
      mode,
      sensitiveKeys,
      error: `Unknown subcommand "${argv[0]}". Use: tracecloak run -- <command>`,
    };
  }

  while (idx < argv.length) {
    const arg = argv[idx];
    if (arg === '--') {
      idx++;
      break;
    }
    if (arg === '--help' || arg === '-h') {
      return { command: '', args: [], mode, sensitiveKeys, help: true };
    }
    if (arg.startsWith('--mode=')) {
      const m = arg.slice('--mode='.length).trim().toLowerCase();
      if (m === 'off' || m === 'partial' || m === 'full') {
        mode = m;
      } else {
        return {
          command: '',
          args: [],
          mode,
          sensitiveKeys,
          error: `Invalid mode "${m}". Expected off, partial, or full.`,
        };
      }
      idx++;
      continue;
    }
    if (arg.startsWith('--keys=')) {
      const rawKeys = arg.slice('--keys='.length).split(',');
      for (const k of rawKeys) {
        if (k.trim()) sensitiveKeys.push(k.trim());
      }
      idx++;
      continue;
    }
    if (arg.startsWith('-')) {
      return {
        command: '',
        args: [],
        mode,
        sensitiveKeys,
        error: `Unknown flag "${arg}". Put command flags after "--".`,
      };
    }
    break;
  }

  if (idx >= argv.length) {
    return {
      command: '',
      args: [],
      mode,
      sensitiveKeys,
      error: 'Missing command. Usage: tracecloak run -- <command> [args...]',
    };
  }

  return {
    command: argv[idx],
    args: argv.slice(idx + 1),
    mode,
    sensitiveKeys,
  };
}

/**
 * Loads values from local `.env*` and `local.properties` files transiently
 * into memory for exact-match redaction.
 */
export function loadLocalEnvSecrets(cwd: string): string[] {
  const secrets: string[] = [];
  for (const file of ENV_FILES) {
    const fullPath = path.join(cwd, file);
    if (!fs.existsSync(fullPath)) continue;
    try {
      const content = fs.readFileSync(fullPath, 'utf-8');
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx <= 0) continue;
        let val = trimmed.slice(eqIdx + 1).trim();
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        if (val.length >= 4) {
          secrets.push(val);
        }
      }
    } catch {
      // Ignore unreadable env files
    }
  }
  return secrets;
}

/**
 * Line-buffered stream redactor so secrets split across stdout/stderr chunks
 * are still caught cleanly without delaying completed lines.
 */
export function createLineRedactor(
  engine: RedactionEngine,
  onOutput: (chunk: string) => void
): { push: (chunk: string) => void; flush: () => void } {
  let buffer = '';

  return {
    push(chunk: string): void {
      buffer += chunk;
      let nlIdx: number;
      while ((nlIdx = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, nlIdx + 1);
        buffer = buffer.slice(nlIdx + 1);
        onOutput(engine.redact(line).text);
      }
    },
    flush(): void {
      if (buffer.length > 0) {
        onOutput(engine.redact(buffer).text);
        buffer = '';
      }
    },
  };
}

/**
 * Spawns [command] with [args], redacting stdout and stderr in real time.
 */
export function runMaskedCommand(
  parsed: ParsedRunArgs,
  cwd: string = process.cwd()
): Promise<number> {
  const exactMatches = loadLocalEnvSecrets(cwd);
  const engine = new RedactionEngine({
    defaultMode: parsed.mode,
    exactMatches,
    sensitiveKeys: parsed.sensitiveKeys,
  });

  return new Promise((resolve) => {
    const startChild = (useCmdShell: boolean) => {
      const cmd = useCmdShell ? (process.env.ComSpec || 'cmd.exe') : parsed.command;
      const args = useCmdShell
        ? ['/d', '/s', '/c', [parsed.command, ...parsed.args].map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(' ')]
        : parsed.args;

      const child = spawn(cmd, args, {
        cwd,
        shell: false,
        stdio: ['inherit', 'pipe', 'pipe'],
      });

      const outRedactor = createLineRedactor(engine, (text) => process.stdout.write(text));
      const errRedactor = createLineRedactor(engine, (text) => process.stderr.write(text));

      child.stdout?.on('data', (data: Buffer) => outRedactor.push(data.toString('utf-8')));
      child.stderr?.on('data', (data: Buffer) => errRedactor.push(data.toString('utf-8')));

      child.on('error', (err: NodeJS.ErrnoException) => {
        if (!useCmdShell && process.platform === 'win32' && err.code === 'ENOENT') {
          startChild(true);
          return;
        }
        errRedactor.flush();
        process.stderr.write(`TraceCloak: Failed to run "${parsed.command}": ${err.message}\n`);
        resolve(1);
      });

      child.on('close', (code) => {
        outRedactor.flush();
        errRedactor.flush();
        resolve(code ?? 0);
      });
    };

    startChild(false);
  });
}

function printHelp(): void {
  process.stdout.write(
    [
      'TraceCloak CLI — Mask secrets in any terminal command output',
      '',
      'Usage:',
      '  tracecloak run [--mode=partial|full|off] [--keys=key1,key2] -- <command> [args...]',
      '',
      'Examples:',
      '  tracecloak run -- node app.js',
      '  tracecloak run --mode=full --keys=xyz_key -- flutter run',
      '',
    ].join('\n')
  );
}

if (typeof require !== 'undefined' && require.main === module) {
  const parsed = parseRunArgs(process.argv.slice(2));
  if (parsed.help) {
    printHelp();
    process.exit(0);
  }
  if (parsed.error) {
    process.stderr.write(`TraceCloak: ${parsed.error}\n`);
    process.exit(1);
  }
  runMaskedCommand(parsed).then((code) => process.exit(code));
}
