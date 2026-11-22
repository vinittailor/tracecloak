import { RedactionEngine, MaskMode, partialMask, fullMask } from '@tracecloak/core';

export type LogSink = (...args: any[]) => void;

export class SecureLog {
  private static engine: RedactionEngine = new RedactionEngine({ defaultMode: 'partial' });
  private static sink: LogSink = console.log;

  /**
   * Set custom logging sink (default is console.log).
   */
  public static setLogSink(customSink: LogSink): void {
    this.sink = customSink;
  }

  /**
   * Adjust active masking mode ('off', 'partial', or 'full').
   */
  public static setMode(mode: MaskMode): void {
    this.engine.setMode(mode);
  }

  public static getMode(): MaskMode {
    return this.engine.getMode();
  }

  /**
   * Ingest exact secrets into the engine.
   */
  public static addExactMatches(secrets: string[]): void {
    this.engine.addExactMatches(secrets);
  }

  /**
   * Convenience single-value masking helper.
   * Works in both development and production.
   */
  public static mask(value: string, mode: MaskMode = 'partial'): string {
    if (!value) return '';
    if (mode === 'full') {
      return fullMask(value);
    }
    return partialMask(value);
  }

  /**
   * Structured, auto find-and-replace logging across strings and objects.
   * Gated by process.env.NODE_ENV !== 'production' for complete bundler Dead Code Elimination (DCE).
   */
  public static print(message?: any, ...optionalParams: any[]): void {
    // Zero production footprint: bundlers tree-shake this branch when compiling for production
    if (process.env.NODE_ENV === 'production') {
      return;
    }

    const redactedMessage = this.sanitizeValue(message);
    const redactedParams = optionalParams.map((p) => this.sanitizeValue(p));

    this.sink(redactedMessage, ...redactedParams);
  }

  /**
   * Recursively sanitizes strings, arrays, and objects.
   */
  public static sanitizeValue(val: any): any {
    if (val === null || val === undefined) {
      return val;
    }

    if (typeof val === 'string') {
      return this.engine.redact(val).text;
    }

    if (Array.isArray(val)) {
      return val.map((item) => this.sanitizeValue(item));
    }

    if (typeof val === 'object') {
      // Don't recurse into special objects like Error, Buffer, Date
      if (val instanceof Date) return val;
      if (val instanceof Error) {
        val.message = this.engine.redact(val.message).text;
        if (val.stack) {
          val.stack = this.engine.redact(val.stack).text;
        }
        return val;
      }

      const sanitizedObj: Record<string, any> = {};
      for (const [key, propVal] of Object.entries(val)) {
        sanitizedObj[key] = this.sanitizeValue(propVal);
      }
      return sanitizedObj;
    }

    return val;
  }
}

