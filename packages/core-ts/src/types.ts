export type MaskMode = 'off' | 'partial' | 'full';

export type Severity = 'high' | 'medium' | 'low';

export type Confidence = 'confirmed' | 'heuristic' | 'entropy';

export interface SecretRule {
  id: string;
  name: string;
  description: string;
  category: string;
  severity: Severity;
  confidence: Confidence;
  cwe: string;
  regex: string;
  flags?: string;
  prefix?: string;
  logOnly?: boolean;
  examples?: {
    match?: string[];
    noMatch?: string[];
  };
}

export interface RedactionEvent {
  ruleId: string;
  ruleName: string;
  category: string;
  severity: Severity;
  confidence: Confidence;
  cwe: string;
  start: number;
  end: number;
  maskedLength: number;
  preview: string;
  timestamp: number;
}

export interface RedactionResult {
  text: string;
  redactedCount: number;
  events: RedactionEvent[];
  mode: MaskMode;
  durationMs: number;
}

export interface RedactionEngineOptions {
  rules?: SecretRule[];
  defaultMode?: MaskMode;
  exactMatches?: string[];
  sensitiveKeys?: string[];
  entropyThreshold?: number;
  minEntropyLength?: number;
  onRedact?: (event: RedactionEvent) => void;
}

