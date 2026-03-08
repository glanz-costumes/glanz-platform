/**
 * In-memory sliding window rate limiter for Next.js Middleware.
 * This stores request timestamps in a Map, keyed by an identifier (e.g., IP).
 */

interface RateLimitConfig {
  limit: number;      // Max number of requests
  windowMs: number;   // Time window in milliseconds
}

class RateLimiter {
  private store = new Map<string, number[]>();

  /**
   * Checks if a request should be rate limited.
   * Returns true if limited, false otherwise.
   */
  public isRateLimited(id: string, config: RateLimitConfig): boolean {
    const now = Date.now();
    const windowStart = now - config.windowMs;

    // Get existing timestamps for this ID
    let timestamps = this.store.get(id) || [];

    // Filter out timestamps outside the current window
    timestamps = timestamps.filter(t => t > windowStart);

    if (timestamps.length >= config.limit) {
      return true;
    }

    // Add current timestamp and update store
    timestamps.push(now);
    this.store.set(id, timestamps);
    
    // Optional: Periodic cleanup could be added here or via a separate process
    // For middleware, we keep it light.
    
    return false;
  }

  /**
   * Get remaining requests for an ID within a window
   */
  public getRemaining(id: string, config: RateLimitConfig): number {
    const now = Date.now();
    const windowStart = now - config.windowMs;
    const timestamps = (this.store.get(id) || []).filter(t => t > windowStart);
    return Math.max(0, config.limit - timestamps.length);
  }
}

// Export a singleton instance
export const rateLimiter = new RateLimiter();
