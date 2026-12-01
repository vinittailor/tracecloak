import { ConsoleAuditEvent, LogFilterOptions, AuditStats } from './types.js';

export class AuditBuffer {
  private events: ConsoleAuditEvent[] = [];
  private maxCapacity: number;
  private seq = 0;

  constructor(maxCapacity = 1000) {
    this.maxCapacity = maxCapacity;
  }

  public add(
    event: Omit<ConsoleAuditEvent, 'id' | 'timestamp'> & { timestamp?: number }
  ): ConsoleAuditEvent {
    this.seq++;
    const fullEvent: ConsoleAuditEvent = {
      ...event,
      id: `evt_${Date.now()}_${this.seq}`,
      timestamp: event.timestamp ?? Date.now(),
    };

    this.events.unshift(fullEvent); // newest first

    if (this.events.length > this.maxCapacity) {
      this.events.length = this.maxCapacity;
    }

    return fullEvent;
  }

  public query(options: LogFilterOptions = {}): ConsoleAuditEvent[] {
    let result = this.events;

    if (options.category) {
      const cat = options.category.toLowerCase();
      result = result.filter((e) => e.category.toLowerCase() === cat);
    }

    if (options.severity) {
      const sev = options.severity.toLowerCase();
      result = result.filter((e) => e.severity.toLowerCase() === sev);
    }

    if (options.confidence) {
      const conf = options.confidence.toLowerCase();
      result = result.filter((e) => e.confidence.toLowerCase() === conf);
    }

    if (options.search) {
      const term = options.search.toLowerCase();
      result = result.filter(
        (e) =>
          e.ruleName.toLowerCase().includes(term) ||
          e.ruleId.toLowerCase().includes(term) ||
          e.cwe.toLowerCase().includes(term) ||
          e.source.toLowerCase().includes(term) ||
          e.preview.toLowerCase().includes(term)
      );
    }

    if (options.limit && options.limit > 0) {
      result = result.slice(0, options.limit);
    }

    return result;
  }

  public removeBySource(source: string): void {
    this.events = this.events.filter((e) => e.source !== source);
  }

  public getStats(): AuditStats {
    const stats: AuditStats = {
      total: this.events.length,
      byCategory: {},
      bySeverity: {},
      byConfidence: {},
    };

    for (const e of this.events) {
      stats.byCategory[e.category] = (stats.byCategory[e.category] || 0) + 1;
      stats.bySeverity[e.severity] = (stats.bySeverity[e.severity] || 0) + 1;
      stats.byConfidence[e.confidence] = (stats.byConfidence[e.confidence] || 0) + 1;
    }

    return stats;
  }

  public clear(): void {
    this.events = [];
    this.seq = 0;
  }

  public size(): number {
    return this.events.length;
  }
}

