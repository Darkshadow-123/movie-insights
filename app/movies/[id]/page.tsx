import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { getMovieById, getTrailerWithComments } from '@/app/lib';
import { getCastAndCrew } from '@/app/lib/imdb8Client';
import { getAnonId } from '@/app/lib/identity';
import { isInWishlist } from '@/app/lib/wishlistStore';
import { recordMovieInSitemap } from '@/app/lib/sitemapStore';
import { buildMovieJsonLd } from '@/app/lib/movieSchema';
import {
  absoluteUrl,
  isCrawlerUserAgent,
  SITE_NAME,
  splitCsvList,
} from '@/app/lib/site';
import {
  analyzeCombined,
  getFallbackSentiment,
  peekCachedSentiment,
} from '@/app/services/sentimentService';
import { CastData, SentimentData } from '@/app/types';
import { ErrorDisplay } from '@/app/components/common/ErrorDisplay';
import { JsonLd } from '@/app/components/common/JsonLd';
import { MovieDetailsClient } from './MovieDetailsClient';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id: imdbId } = await params;

  if (!/^tt\d{7,9}$/.test(imdbId)) {
    return {
      title: 'Movie Not Found',
      robots: { index: false, follow: false },
    };
  }

  const movie = await getMovieById(imdbId);
  if (movie.Response === 'False') {
    return {
      title: 'Movie Not Found',
      robots: { index: false, follow: false },
    };
  }

  const title = movie.Title || imdbId;
  const year = movie.Year && movie.Year !== 'N/A' ? ` (${movie.Year})` : '';
  const pageTitle = `${title}${year} — AI Sentiment, Rating, Trailer & Cast`;
  const plotSnippet =
    movie.Plot && movie.Plot !== 'N/A'
      ? movie.Plot.slice(0, 150) + (movie.Plot.length > 150 ? '...' : '')
      : '';

  const parts = [
    `${title}${year}`,
    movie.imdbRating && movie.imdbRating !== 'N/A'
      ? `IMDb ${movie.imdbRating}/10 (${movie.imdbVotes || 'N/A'} votes)`
      : '',
    movie.Director && movie.Director !== 'N/A'
      ? `Directed by ${movie.Director}`
      : '',
    movie.Actors && movie.Actors !== 'N/A'
      ? `Starring ${movie.Actors}`
      : '',
  ].filter(Boolean);

  const description = `${parts.join(' • ')}. ${plotSnippet || 'AI audience sentiment, cast, and trailer insights.'}`;
  const canonicalPath = `/movies/${imdbId}`;
  const ogImageUrl = absoluteUrl(`/movies/${imdbId}/opengraph-image`);

  return {
    title: pageTitle,
    description,
    keywords: [
      title,
      `${title} reviews`,
      `${title} audience sentiment`,
      `${title} cast`,
      `${title} trailer`,
      ...splitCsvList(movie.Genre),
    ],
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: 'video.movie',
      url: absoluteUrl(canonicalPath),
      siteName: SITE_NAME,
      title: pageTitle,
      description,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${title}${year} — Brew AI Movie Insights`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function MoviePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: imdbId } = await params;

  // Validate IMDb ID format
  if (!/^tt\d{7,9}$/.test(imdbId)) {
    return (
      <ErrorDisplay
        title="Invalid Movie ID"
        message="Invalid IMDb ID format. Expected an ID like tt0133093."
      />
    );
  }

  // Fetched once, synchronously. Measured latency: OMDb + YouTube
  // together land around 1-1.5s on a cold (uncached) request.
  const movieData = await getMovieById(imdbId);
  if (movieData.Response === 'False') {
    console.warn(`[movie] failed to load ${imdbId}:`, movieData.Error);
    return (
      <ErrorDisplay
        title="Movie Unavailable"
        message={movieData.Error || 'Movie not found'}
      />
    );
  }

  const title = movieData.Title || '';
  const year = movieData.Year || '';
  const rating = movieData.imdbRating || '0';

  const [youtubeResult, fetchedCast, anonId, cachedSentiment, headersList] =
    await Promise.all([
      getTrailerWithComments(title, year),
      getCastAndCrew(imdbId),
      getAnonId(),
      peekCachedSentiment(title, rating),
      headers(),
    ]);

  const trailerComments =
    youtubeResult.comments.comments.length > 0 ? youtubeResult.comments : null;

  const isSaved = anonId ? await isInWishlist(anonId, imdbId) : false;

  // Ensure cast is always available in SSR HTML even if RapidAPI quota is reached
  const actorNames = splitCsvList(movieData.Actors);
  const initialCast: CastData | null =
    fetchedCast.cast.length > 0
      ? fetchedCast
      : actorNames.length > 0
      ? {
          cast: actorNames.map((name, i) => ({
            id: `omdb-actor-${i}`,
            name,
            character: '',
            image: null,
            imageHeight: 0,
            imageWidth: 0,
          })),
        }
      : null;

  const isCrawler = isCrawlerUserAgent(headersList.get('user-agent'));
  let initialSentiment: SentimentData | null = cachedSentiment;
  let initialIsFallback = false;

  // For search and AI crawlers, wait inline for Gemini sentiment when not yet cached
  if (!initialSentiment && isCrawler) {
    try {
      initialSentiment = await analyzeCombined(
        title,
        movieData.Plot || '',
        rating,
        youtubeResult.comments.comments
      );
    } catch {
      initialSentiment = getFallbackSentiment(rating, movieData.Plot || '');
      initialIsFallback = true;
    }
  }

  void recordMovieInSitemap(imdbId);

  const jsonLd = buildMovieJsonLd({
    movie: movieData,
    imdbId,
    castData: initialCast,
    trailerId: youtubeResult.trailerId,
    trailerPublishedAt: youtubeResult.trailerPublishedAt,
    sentiment: initialSentiment,
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <MovieDetailsClient
        isSaved={isSaved}
        movie={movieData}
        imdbId={imdbId}
        trailerId={youtubeResult.trailerId}
        youtubeStatus={youtubeResult.status}
        youtubeMessage={youtubeResult.statusMessage}
        trailerComments={trailerComments}
        initialCast={initialCast}
        initialSentiment={initialSentiment}
        initialIsFallback={initialIsFallback}
      />
    </>
  );
}