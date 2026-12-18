/**
 * Simple in-memory sliding-window rate limiter keyed by user.
 * Good enough for a single bot instance; swap for Redis when running several replicas.
 */
export class RateLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  /** Records a hit and returns true when the key is still within its limit. */
  allow(key: string): boolean {
    const now = this.now();
    const since = now - this.windowMs;
    const recent = (this.hits.get(key) ?? []).filter((ts) => ts > since);
    if (recent.length >= this.limit) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(now);
    this.hits.set(key, recent);
    if (this.hits.size > 10_000) this.sweep(since);
    return true;
  }

  private sweep(since: number): void {
    for (const [key, list] of this.hits) {
      if (!list.some((ts) => ts > since)) this.hits.delete(key);
    }
  }
}
