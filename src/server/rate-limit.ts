export interface RateLimiter {
  /** Seconds to wait before trying again, or 0 if the request may go ahead. */
  check(client: string): number;
}

interface Limits {
  perClient: number;
  windowMs: number;
  /** Keeps one visitor from using up the whole day's budget. */
  perClientPerDay: number;
  /** Ceiling for all clients together. It caps what the Claude API can cost in a day. */
  perDay: number;
  now?: () => number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Counts in memory, which is enough for one server; a restart resets it. */
export function createRateLimiter({
  perClient,
  windowMs,
  perClientPerDay,
  perDay,
  now = Date.now,
}: Limits): RateLimiter {
  const counts = new Map<string, number>();
  const dayCounts = new Map<string, number>();
  let windowStart = now();
  let dayStart = now();
  let today = 0;

  return {
    check(client) {
      const time = now();
      if (time - windowStart >= windowMs) {
        counts.clear();
        windowStart = time;
      }
      if (time - dayStart >= DAY_MS) {
        today = 0;
        dayCounts.clear();
        dayStart = time;
      }

      const count = counts.get(client) ?? 0;
      const dayCount = dayCounts.get(client) ?? 0;
      if (today >= perDay || dayCount >= perClientPerDay) {
        return secondsUntil(dayStart + DAY_MS, time);
      }
      if (count >= perClient) return secondsUntil(windowStart + windowMs, time);
      counts.set(client, count + 1);
      dayCounts.set(client, dayCount + 1);
      today += 1;
      return 0;
    },
  };
}

function secondsUntil(end: number, time: number): number {
  return Math.max(1, Math.ceil((end - time) / 1000));
}
