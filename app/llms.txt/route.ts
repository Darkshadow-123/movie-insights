import { SITE_NAME, SITE_DESCRIPTION, SITE_URL, absoluteUrl } from '../lib/site';
import { getGenres, listTitles } from '../lib/watchmodeClient';

export const revalidate = 3600;

export async function GET() {
  const lines: string[] = [
    `# ${SITE_NAME}`,
    '',
    `> ${SITE_DESCRIPTION}`,
    '',
    `Canonical URL: ${SITE_URL}`,
    `Sitemap: ${absoluteUrl('/sitemap.xml')}`,
    '',
    '## Data Sources',
    '- OMDb API: Plot synopses, IMDb ratings, vote counts, runtime, content ratings, directors, and cast.',
    '- Watchmode API: Movie discovery catalog, genre filtering, and title search.',
    '- YouTube Data API v3: Official movie trailers and top viewer comments.',
    '- Google Gemini AI: Audience sentiment classification (positive/mixed/negative %) and editorial summary combining plot, rating, and viewer reactions.',
    '',
    '## Key URL Patterns',
    `- Discovery Home: ${absoluteUrl('/')}`,
    `- Genre Browse: ${absoluteUrl('/?genre={genreId}')}`,
    `- Movie Insights Page: ${absoluteUrl('/movies/{imdbId}')} (e.g., tt0133093)`,
    `- Movie Markdown Brief (LLM-friendly): ${absoluteUrl('/movies/{imdbId}/llms.txt')}`,
    '',
  ];

  try {
    const genres = await getGenres();
    if (Array.isArray(genres) && genres.length > 0) {
      lines.push('## Genres');
      for (const genre of genres.slice(0, 20)) {
        lines.push(`- [${genre.name}](${absoluteUrl(`/?genre=${genre.id}`)})`);
      }
      lines.push('');
    }
  } catch {
    // Ignore if genres cannot be fetched
  }

  try {
    const popular = await listTitles({ sortBy: 'popularity_desc', page: 1, limit: 20 });
    const titles = (popular.titles || []).filter((t) => /^tt\d{7,8}$/.test(t.imdb_id));
    if (titles.length > 0) {
      lines.push('## Popular Movie Briefs');
      for (const item of titles) {
        lines.push(
          `- [${item.title} (${item.year})](${absoluteUrl(`/movies/${item.imdb_id}`)}) — [LLM Brief](${absoluteUrl(`/movies/${item.imdb_id}/llms.txt`)})`
        );
      }
      lines.push('');
    }
  } catch {
    // Ignore if Watchmode list cannot be fetched
  }

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}

