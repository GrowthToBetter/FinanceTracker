import "dotenv/config";
import { Redis } from "ioredis";
import { logger } from "./logging.js";

const MAX_MEMORY_ENTRIES = 500;
const memoryStore = new Map<string, { value: string; expiresAt: number }>();

const redisUrl = process.env.REDIS_URL;

export const redisClient = redisUrl
  ? new Redis(redisUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      connectTimeout: 5000,
      retryStrategy(times) {
        if (times > 2) {
          return null;
        }
        return Math.min(times * 200, 1000);
      },
    })
  : null;

let redisAvailable = Boolean(redisClient);
let activeOps = 0;

const refStream = (): void => {
  activeOps++;
  const stream = (redisClient as any)?.stream;
  if (stream && typeof stream.ref === "function") {
    stream.ref();
  }
};

const unrefStream = (): void => {
  activeOps = Math.max(0, activeOps - 1);
  if (activeOps === 0) {
    const stream = (redisClient as any)?.stream;
    if (stream && typeof stream.unref === "function") {
      stream.unref();
    }
  }
};

if (redisClient) {
  redisClient.on("error", (err) => {
    redisAvailable = false;
    logger.warn(`Redis warn: ${err.message}`);
  });

  redisClient.on("ready", () => {
    redisAvailable = true;
    if (activeOps === 0) {
      const stream = (redisClient as any)?.stream;
      if (stream && typeof stream.unref === "function") {
        stream.unref();
      }
    }
    logger.info("Redis client ready");
  });
}

export const getDashboardSummaryCacheKey = (userId: number): string =>
  `dashboard:summary:${userId}`;

export const getDashboardCashflowCacheKey = (userId: number): string =>
  `dashboard:cashflow:${userId}`;

const pruneMemoryStore = (): void => {
  const now = Date.now();
  for (const [k, entry] of memoryStore.entries()) {
    if (now > entry.expiresAt) {
      memoryStore.delete(k);
    }
  }
  while (memoryStore.size >= MAX_MEMORY_ENTRIES) {
    const oldestKey = memoryStore.keys().next().value;
    if (oldestKey === undefined) {
      break;
    }
    memoryStore.delete(oldestKey);
  }
};

const getFromMemory = <T>(key: string): T | null => {
  const entry = memoryStore.get(key);
  if (!entry) {
    return null;
  }
  if (Date.now() > entry.expiresAt) {
    memoryStore.delete(key);
    return null;
  }
  memoryStore.delete(key);
  memoryStore.set(key, entry);
  return JSON.parse(entry.value) as T;
};

const setInMemory = (key: string, serialized: string, ttlSeconds: number): void => {
  memoryStore.delete(key);
  if (memoryStore.size >= MAX_MEMORY_ENTRIES) {
    pruneMemoryStore();
  }
  memoryStore.set(key, {
    value: serialized,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
};

export const getCache = async <T>(key: string): Promise<T | null> => {
  if (redisClient && redisAvailable) {
    refStream();
    try {
      const cached = await redisClient.get(key);
      if (cached) {
        return JSON.parse(cached) as T;
      }
      return null;
    } catch (err: any) {
      redisAvailable = false;
      logger.warn(`Redis GET fallback: ${err.message}`);
    } finally {
      unrefStream();
    }
  }
  return getFromMemory<T>(key);
};

export const setCache = async (
  key: string,
  value: unknown,
  ttlSeconds = 300
): Promise<void> => {
  const serialized = JSON.stringify(value);

  if (redisClient && redisAvailable) {
    refStream();
    try {
      await redisClient.set(key, serialized, "EX", ttlSeconds);
      return;
    } catch (err: any) {
      redisAvailable = false;
      logger.warn(`Redis SET fallback: ${err.message}`);
    } finally {
      unrefStream();
    }
  }

  setInMemory(key, serialized, ttlSeconds);
};

export const deleteCache = async (...keys: string[]): Promise<void> => {
  for (const key of keys) {
    memoryStore.delete(key);
  }

  if (redisClient && redisAvailable && keys.length > 0) {
    refStream();
    try {
      await redisClient.del(...keys);
    } catch (err: any) {
      redisAvailable = false;
      logger.warn(`Redis DEL fallback: ${err.message}`);
    } finally {
      unrefStream();
    }
  }
};

export const incrementRateLimitCounter = async (
  key: string,
  windowSeconds: number
): Promise<number> => {
  if (redisClient && redisAvailable) {
    refStream();
    try {
      const count = await redisClient.incr(key);
      if (count === 1) {
        await redisClient.expire(key, windowSeconds);
      }
      return count;
    } catch (err: any) {
      redisAvailable = false;
      logger.warn(`Redis INCR fallback: ${err.message}`);
    } finally {
      unrefStream();
    }
  }

  const now = Date.now();
  const existing = memoryStore.get(key);
  if (!existing || now > existing.expiresAt) {
    setInMemory(key, JSON.stringify(1), windowSeconds);
    return 1;
  }
  const nextCount = (JSON.parse(existing.value) as number) + 1;
  memoryStore.set(key, {
    value: JSON.stringify(nextCount),
    expiresAt: existing.expiresAt,
  });
  return nextCount;
};

export const invalidateDashboardCache = async (userId: number): Promise<void> => {
  const summaryKey = getDashboardSummaryCacheKey(userId);
  const cashflowKey = getDashboardCashflowCacheKey(userId);
  await deleteCache(summaryKey, cashflowKey);
};
