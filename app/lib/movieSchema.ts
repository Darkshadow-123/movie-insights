import { CastData, MovieData, SentimentData } from '../types';
import {
  absoluteUrl,
  parseIsoDate,
  parseIsoDuration,
  parseRatingCount,
  SITE_NAME,
  SITE_URL,
  splitCsvList,
} from './site';

export interface MovieFaqItem {
  question: string;
  answer: string;
}

export function buildMovieFaqs(
  movie: MovieData,
  sentiment: SentimentData | null
): MovieFaqItem[] {
  const title = movie.Title || 'this movie';
  const yearSuffix = movie.Year && movie.Year !== 'N/A' ? ` (${movie.Year})` : '';
  const genres = splitCsvList(movie.Genre);
  const director = movie.Director && movie.Director !== 'N/A' ? movie.Director : '';
  const actors = movie.Actors && movie.Actors !== 'N/A' ? movie.Actors : '';
  const plot = movie.Plot && movie.Plot !== 'N/A' ? movie.Plot : '';
  const rating = movie.imdbRating && movie.imdbRating !== 'N/A' ? movie.imdbRating : '';
  const votes = movie.imdbVotes && movie.imdbVotes !== 'N/A' ? movie.imdbVotes : '';
  const rated = movie.Rated && movie.Rated !== 'N/A' ? movie.Rated : '';
  const runtime = movie.Runtime && movie.Runtime !== 'N/A' ? movie.Runtime : '';
  const released = movie.Released && movie.Released !== 'N/A' ? movie.Released : '';

  const faqs: MovieFaqItem[] = [];

  if (plot) {
    const genreClause = genres.length > 0 ? `${genres.join(', ')} film` : 'film';
    const directorClause = director ? ` directed by ${director}` : '';
    faqs.push({
      question: `What is ${title}${yearSuffix} about?`,
      answer: `${title}${yearSuffix} is a ${genreClause}${directorClause}. ${plot}`,
    });
  }

  if (sentiment) {
    faqs.push({
      question: `What is the audience sentiment for ${title}?`,
      answer: `Audience sentiment for ${title} is ${sentiment.classification} (${sentiment.positive}% positive, ${sentiment.mixed}% mixed, ${sentiment.negative}% negative). ${sentiment.summary}`,
    });
  } else if (rating) {
    faqs.push({
      question: `What is the audience sentiment for ${title}?`,
      answer: `${title} holds a ${rating}/10 IMDb rating${votes ? ` across ${votes} votes` : ''}. AI-powered sentiment analysis combining plot details and YouTube trailer reactions is currently loading.`,
    });
  }

  if (director || actors) {
    const parts: string[] = [];
    if (director) parts.push(`directed by ${director}`);
    if (actors) parts.push(`stars ${actors}`);
    faqs.push({
      question: `Who directed and stars in ${title}?`,
      answer: `${title}${yearSuffix} is ${parts.join(' and ')}.`,
    });
  }

  if (rating || runtime || rated || released) {
    const details: string[] = [];
    if (rating) details.push(`IMDb rating of ${rating}/10${votes ? ` (${votes} votes)` : ''}`);
    if (rated) details.push(`content rating ${rated}`);
    if (runtime) details.push(`runtime of ${runtime}`);
    if (released) details.push(`released on ${released}`);
    faqs.push({
      question: `What is ${title}'s IMDb rating and runtime?`,
      answer: `${title} has an ${details.join(', ')}.`,
    });
  }

  return faqs;
}

function resolveVideoUploadDate(
  trailerPublishedAt: string | null | undefined,
  datePublished: string | undefined
): string | undefined {
  if (trailerPublishedAt) {
    const trimmed = trailerPublishedAt.trim();
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(trimmed)) {
      return trimmed;
    }
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  if (datePublished && /^\d{4}-\d{2}-\d{2}$/.test(datePublished)) {
    return `${datePublished}T00:00:00Z`;
  }
  return undefined;
}

export function buildMovieJsonLd(params: {
  movie: MovieData;
  imdbId: string;
  castData?: CastData | null;
  trailerId?: string | null;
  trailerPublishedAt?: string | null;
  sentiment?: SentimentData | null;
}) {
  const { movie, imdbId, castData, trailerId, trailerPublishedAt, sentiment } = params;
  const pageUrl = absoluteUrl(`/movies/${imdbId}`);
  const title = movie.Title || imdbId;
  const genres = splitCsvList(movie.Genre);
  const directors = splitCsvList(movie.Director);
  const actorNames =
    castData && castData.cast.length > 0
      ? castData.cast.map((c) => c.name).filter(Boolean)
      : splitCsvList(movie.Actors);
  const languages = splitCsvList(movie.Language);
  const duration = parseIsoDuration(movie.Runtime);
  const datePublished = parseIsoDate(movie.Released, movie.Year);
  const ratingCount = parseRatingCount(movie.imdbVotes);
  const hasPoster = Boolean(movie.Poster && movie.Poster !== 'N/A' && movie.Poster.startsWith('http'));
  const posterUrl = hasPoster ? movie.Poster : absoluteUrl(`/movies/${imdbId}/opengraph-image`);

  const movieEntity: Record<string, unknown> = {
    '@type': 'Movie',
    '@id': `${pageUrl}#movie`,
    name: title,
    url: pageUrl,
    image: posterUrl,
    sameAs: [`https://www.imdb.com/title/${imdbId}/`],
  };

  if (movie.Plot && movie.Plot !== 'N/A') movieEntity.description = movie.Plot;
  if (datePublished) movieEntity.datePublished = datePublished;
  if (duration) movieEntity.duration = duration;
  if (genres.length > 0) movieEntity.genre = genres;
  if (languages.length > 0) movieEntity.inLanguage = languages;
  if (movie.Rated && movie.Rated !== 'N/A') movieEntity.contentRating = movie.Rated;

  if (directors.length > 0) {
    movieEntity.director = directors.map((name) => ({ '@type': 'Person', name }));
  }

  if (actorNames.length > 0) {
    movieEntity.actor = actorNames.map((name) => ({ '@type': 'Person', name }));
  }

  const ratingNum = parseFloat(movie.imdbRating);
  if (Number.isFinite(ratingNum) && ratingNum > 0 && ratingCount) {
    movieEntity.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: ratingNum,
      bestRating: 10,
      worstRating: 1,
      ratingCount,
    };
  }

  if (sentiment) {
    movieEntity.review = {
      '@type': 'Review',
      name: `AI Audience Sentiment Analysis for ${title}`,
      reviewBody: sentiment.summary,
      author: {
        '@type': 'Organization',
        name: SITE_NAME,
        url: SITE_URL,
      },
      reviewRating: {
        '@type': 'Rating',
        ratingValue: Math.max(1, Math.min(10, Number((sentiment.positive / 10).toFixed(1)))),
        bestRating: 10,
        worstRating: 1,
      },
    };
  }

  if (trailerId) {
    const uploadDate = resolveVideoUploadDate(trailerPublishedAt, datePublished);
    movieEntity.trailer = {
      '@type': 'VideoObject',
      name: `${title} Official Trailer`,
      description: `Official trailer for ${title}${movie.Year ? ` (${movie.Year})` : ''}.`,
      thumbnailUrl: `https://i.ytimg.com/vi/${trailerId}/hqdefault.jpg`,
      embedUrl: `https://www.youtube.com/embed/${trailerId}`,
      ...(uploadDate ? { uploadDate } : {}),
    };
  }

  const breadcrumbEntity: Record<string, unknown> = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: absoluteUrl('/'),
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: title,
        item: pageUrl,
      },
    ],
  };

  const graph: Array<Record<string, unknown>> = [movieEntity, breadcrumbEntity];

  const faqs = buildMovieFaqs(movie, sentiment ?? null);
  if (faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

