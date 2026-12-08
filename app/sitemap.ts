import type { MetadataRoute } from 'next';
import { absoluteUrl } from './lib/site';
import { listTitles, getGenres } from './lib/watchmodeClient';
import { getRecordedSitemapMovies } from './lib/sitemapStore';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl('/'),
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
    },
  ];

  // Add genre discovery landing pages
  try {
    const genres = await getGenres();
    if (Array.isArray(genres)) {
      for (const genre of genres) {
        if (genre?.id) {
          entries.push({
            url: absoluteUrl(`/?genre=${genre.id}`),
            lastModified: now,
            changeFrequency: 'weekly',
            priority: 0.8,
          });
        }
      }
    }
  } catch {
    // Watchmode genres unavailable; continue with remaining entries
  }

  // Collect movie IMDb IDs from popular Watchmode pages + Redis analyzed index
  const seenMovieIds = new Set<string>();

  try {
    const pages = await Promise.allSettled([
      listTitles({ sortBy: 'popularity_desc', page: 1, limit: 20 }),
      listTitles({ sortBy: 'popularity_desc', page: 2, limit: 20 }),
      listTitles({ sortBy: 'popularity_desc', page: 3, limit: 20 }),
    ]);

    for (const res of pages) {
      if (res.status === 'fulfilled') {
        for (const title of res.value.titles || []) {
          if (title?.imdb_id && /^tt\d{7,8}$/.test(title.imdb_id)) {
            seenMovieIds.add(title.imdb_id);
          }
        }
      }
    }
  } catch {
    // Watchmode list unavailable; continue with Redis entries
  }

  try {
    const recordedIds = await getRecordedSitemapMovies(1000);
    for (const imdbId of recordedIds) {
      if (/^tt\d{7,8}$/.test(imdbId)) {
        seenMovieIds.add(imdbId);
      }
    }
  } catch {
    // Redis unavailable; continue with Watchmode entries
  }

  for (const imdbId of seenMovieIds) {
    entries.push({
      url: absoluteUrl(`/movies/${imdbId}`),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    });
  }

  return entries;
}

