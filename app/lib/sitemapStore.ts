import { redis } from './redis';

const SITEMAP_MOVIES_KEY = 'sitemap:movies';
const MAX_SITEMAP_MOVIES = 5000;

function hasRedisConfig(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  );
}

export async function recordMovieInSitemap(imdbId: string): Promise<void> {
  if (!hasRedisConfig() || !/^tt\d{7,8}$/.test(imdbId)) return;

  try {
    await redis.zadd(SITEMAP_MOVIES_KEY, {
      score: Date.now(),
      member: imdbId,
    });
    // Trim oldest entries if the set grows beyond MAX_SITEMAP_MOVIES
    const count = await redis.zcard(SITEMAP_MOVIES_KEY);
    if (count > MAX_SITEMAP_MOVIES) {
      await redis.zremrangebyrank(
        SITEMAP_MOVIES_KEY,
        0,
        count - MAX_SITEMAP_MOVIES - 1
      );
    }
  } catch {
    // Non-critical: never interrupt page rendering if Redis is unavailable
  }
}

export async function getRecordedSitemapMovies(
  limit: number = 1000
): Promise<string[]> {
  if (!hasRedisConfig()) return [];

  try {
    const timeout = new Promise<string[]>((resolve) =>
      setTimeout(() => resolve([]), 1500)
    );
    const query = redis.zrange<string[]>(SITEMAP_MOVIES_KEY, 0, limit - 1, {
      rev: true,
    });
    const result = await Promise.race([query, timeout]);
    return Array.isArray(result) ? result : [];
  } catch {
    return [];
  }
}

