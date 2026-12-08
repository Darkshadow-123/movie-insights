import { getMovieById, getTrailerWithComments } from '@/app/lib';
import { getCastAndCrew } from '@/app/lib/imdb8Client';
import { absoluteUrl, SITE_NAME } from '@/app/lib/site';
import {
  analyzeCombined,
  getFallbackSentiment,
  peekCachedSentiment,
} from '@/app/services/sentimentService';
import { recordMovieInSitemap } from '@/app/lib/sitemapStore';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: imdbId } = await params;

  if (!/^tt\d{7,8}$/.test(imdbId)) {
    return new Response('Invalid IMDb ID format.', { status: 400 });
  }

  const movie = await getMovieById(imdbId);
  if (movie.Response === 'False') {
    return new Response(movie.Error || 'Movie not found.', { status: 404 });
  }

  const title = movie.Title || imdbId;
  const year = movie.Year || '';
  const rating = movie.imdbRating || '0';

  const [youtubeResult, castData, cachedSentiment] = await Promise.all([
    getTrailerWithComments(title, year),
    getCastAndCrew(imdbId),
    peekCachedSentiment(title, rating),
  ]);

  let sentiment = cachedSentiment;
  let isFallback = false;

  if (!sentiment) {
    try {
      sentiment = await analyzeCombined(
        title,
        movie.Plot || '',
        rating,
        youtubeResult.comments.comments
      );
    } catch {
      sentiment = getFallbackSentiment(rating, movie.Plot || '');
      isFallback = true;
    }
  }

  void recordMovieInSitemap(imdbId);

  const lines: string[] = [
    `# ${title}${year ? ` (${year})` : ''} — ${SITE_NAME}`,
    '',
    `- Canonical URL: ${absoluteUrl(`/movies/${imdbId}`)}`,
    `- IMDb ID: ${imdbId}`,
    `- IMDb Rating: ${movie.imdbRating || 'N/A'}/10 (${movie.imdbVotes || 'N/A'} votes)`,
    `- Release Date: ${movie.Released || year || 'N/A'}`,
    `- Rated: ${movie.Rated || 'N/A'}`,
    `- Runtime: ${movie.Runtime || 'N/A'}`,
    `- Genres: ${movie.Genre || 'N/A'}`,
    `- Director: ${movie.Director || 'N/A'}`,
    `- Starring: ${movie.Actors || 'N/A'}`,
    youtubeResult.trailerId
      ? `- Official Trailer: https://www.youtube.com/watch?v=${youtubeResult.trailerId}`
      : '- Official Trailer: Unavailable',
    '',
    '## Plot Summary',
    movie.Plot && movie.Plot !== 'N/A' ? movie.Plot : 'No plot summary available.',
    '',
    `## AI Audience Sentiment${isFallback ? ' (Fallback Estimate)' : ''}`,
    `- Overall Classification: ${sentiment.classification}`,
    `- Breakdown: ${sentiment.positive}% positive, ${sentiment.mixed}% mixed, ${sentiment.negative}% negative`,
    `- Summary: ${sentiment.summary}`,
    '',
  ];

  if (castData.cast && castData.cast.length > 0) {
    lines.push('## Top Cast');
    for (const member of castData.cast) {
      lines.push(
        member.character
          ? `- ${member.name} as ${member.character}`
          : `- ${member.name}`
      );
    }
    lines.push('');
  }

  if (youtubeResult.comments.comments.length > 0) {
    lines.push('## Selected YouTube Trailer Comments');
    for (const comment of youtubeResult.comments.comments.slice(0, 5)) {
      lines.push(`- ${comment.author} (${comment.likeCount} likes): ${comment.text}`);
    }
    lines.push('');
  }

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}

