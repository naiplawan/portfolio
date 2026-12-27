// Client-side feedback only. Delivery limits must also be enforced by the email service.
const SCHEMA_VERSION = 1;

interface RateLimitConfig {
  maxAttempts: number;
  windowMs: number;
}

interface RateLimitData {
  version: number;
  attempts: number;
  resetTime: number;
}

const DEFAULT_CONFIG: RateLimitConfig = { maxAttempts: 3, windowMs: 60 * 60 * 1000 };

export class RateLimiter {
  private readonly key: string;
  private readonly config: RateLimitConfig;
  private memory?: RateLimitData;
  private useStorage = true;

  constructor(key: string, config?: Partial<RateLimitConfig>) {
    this.key = `rate_limit_${key}`;
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  private getData(): RateLimitData {
    const empty = { version: SCHEMA_VERSION, attempts: 0, resetTime: Date.now() + this.config.windowMs };
    if (typeof window === 'undefined') return empty;

    let stored: string | null = null;
    if (this.useStorage) {
      try {
        stored = window.localStorage.getItem(this.key);
      } catch {
        this.useStorage = false;
      }
    }
    if (!this.useStorage) return this.memory ?? empty;
    if (!stored) return empty;

    try {
      const data = JSON.parse(stored) as RateLimitData;
      // Older entries have no version. Keep them until the current window ends.
      if ((data.version === undefined || data.version === SCHEMA_VERSION)
        && Number.isSafeInteger(data.attempts) && data.attempts >= 0
        && Number.isFinite(data.resetTime)) {
        return { version: SCHEMA_VERSION, attempts: data.attempts, resetTime: data.resetTime };
      }
    } catch {
      // Invalid entries are replaced on the next successful send.
    }
    return empty;
  }

  private setData(data: RateLimitData): void {
    if (typeof window === 'undefined') return;
    this.memory = data;
    if (!this.useStorage) return;
    try {
      window.localStorage.setItem(this.key, JSON.stringify(data));
    } catch {
      // A blocked write must not undo a successful send or restore a stale counter.
      this.useStorage = false;
    }
  }

  check() {
    const { attempts, maxAttempts, resetIn } = this.getStatus();
    return { allowed: attempts < maxAttempts, remaining: Math.max(0, maxAttempts - attempts), resetIn };
  }

  increment(): void {
    const data = this.getData();
    const now = Date.now();
    this.setData(now >= data.resetTime
      ? { version: SCHEMA_VERSION, attempts: 1, resetTime: now + this.config.windowMs }
      : { ...data, attempts: data.attempts + 1 });
  }

  reset(): void {
    this.memory = undefined;
    if (typeof window === 'undefined' || !this.useStorage) return;
    try {
      window.localStorage.removeItem(this.key);
    } catch {
      this.useStorage = false;
    }
  }

  getStatus() {
    const data = this.getData();
    const now = Date.now();
    return {
      attempts: now >= data.resetTime ? 0 : data.attempts,
      maxAttempts: this.config.maxAttempts,
      resetIn: now >= data.resetTime ? this.config.windowMs : data.resetTime - now,
    };
  }
}

export function formatTimeRemaining(ms: number): string {
  const unit = ms >= 3600000 ? 'hour' : ms >= 60000 ? 'minute' : 'second';
  const size = unit === 'hour' ? 3600000 : unit === 'minute' ? 60000 : 1000;
  const count = Math.max(1, Math.ceil(ms / size));
  return `${count} ${unit}${count === 1 ? '' : 's'}`;
}

export const contactFormLimiter = new RateLimiter('contact_form');
