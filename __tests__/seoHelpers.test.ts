import {
  absoluteUrl,
  isCrawlerUserAgent,
  parseIsoDate,
  parseIsoDuration,
  parseRatingCount,
  SITE_URL,
  splitCsvList,
} from '../app/lib/site';
import { buildMovieFaqs, buildMovieJsonLd } from '../app/lib/movieSchema';
import robots from '../app/robots';
import { MovieData, SentimentData } from '../app/types';

describe('SEO & AEO helpers', () => {
  it('builds canonical URLs using the configured site origin', () => {
    expect(SITE_URL).toBe('https://movie-insights-seven.vercel.app');
    expect(absoluteUrl('/')).toBe('https://movie-insights-seven.vercel.app');
    expect(absoluteUrl('/movies/tt0133093')).toBe(
      'https://movie-insights-seven.vercel.app/movies/tt0133093'
    );
  });

  it('detects search engine and AI answer engine crawlers', () => {
    expect(isCrawlerUserAgent('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')).toBe(true);
    expect(isCrawlerUserAgent('OAI-SearchBot/1.0')).toBe(true);
    expect(isCrawlerUserAgent('PerplexityBot/1.0')).toBe(true);
    expect(isCrawlerUserAgent('Claude-SearchBot/1.0')).toBe(true);
    expect(isCrawlerUserAgent('GPTBot/1.0')).toBe(true);
    expect(
      isCrawlerUserAgent(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36'
      )
    ).toBe(false);
    expect(isCrawlerUserAgent(null)).toBe(false);
  });

  it('parses OMDb durations, release dates, vote counts, and CSV lists', () => {
    expect(parseIsoDuration('136 min')).toBe('PT136M');
    expect(parseIsoDuration('N/A')).toBeUndefined();

    expect(parseIsoDate('31 Mar 1999', '1999')).toBe('1999-03-31');
    expect(parseIsoDate('N/A', '1999')).toBe('1999');
    expect(parseIsoDate('N/A', 'N/A')).toBeUndefined();

    expect(parseRatingCount('2,100,450')).toBe(2100450);
    expect(parseRatingCount('N/A')).toBeUndefined();

    expect(splitCsvList('Action, Sci-Fi, N/A')).toEqual(['Action', 'Sci-Fi']);
  });

  it('generates grounded Movie, AggregateRating, Review, VideoObject, BreadcrumbList, and FAQPage JSON-LD', () => {
    const movie: MovieData = {
      Title: 'The Matrix',
      Year: '1999',
      Rated: 'R',
      Released: '31 Mar 1999',
      Runtime: '136 min',
      Genre: 'Action, Sci-Fi',
      Director: 'Lana Wachowski, Lilly Wachowski',
      Actors: 'Keanu Reeves, Laurence Fishburne, Carrie-Anne Moss',
      Plot: 'A computer hacker learns about the true nature of reality.',
      Poster: 'https://m.media-amazon.com/images/matrix.jpg',
      imdbRating: '8.7',
      imdbVotes: '2,100,000',
      imdbID: 'tt0133093',
      Language: 'English',
    };

    const sentiment: SentimentData = {
      classification: 'positive',
      positive: 90,
      mixed: 7,
      negative: 3,
      summary: 'Viewers praise the groundbreaking visual effects and philosophical themes.',
    };

    const faqs = buildMovieFaqs(movie, sentiment);
    expect(faqs).toHaveLength(4);
    expect(faqs[1].answer).toContain('90% positive');

    const jsonLd = buildMovieJsonLd({
      movie,
      imdbId: 'tt0133093',
      trailerId: 'vKQi3bBA1y8',
      trailerPublishedAt: '2013-02-28T18:10:00Z',
      sentiment,
    });

    expect(jsonLd['@context']).toBe('https://schema.org');
    expect(jsonLd['@graph']).toHaveLength(3);

    const movieSchema = jsonLd['@graph'][0] as Record<string, any>;
    expect(movieSchema['@type']).toBe('Movie');
    expect(movieSchema.duration).toBe('PT136M');
    expect(movieSchema.datePublished).toBe('1999-03-31');
    expect(movieSchema.aggregateRating.ratingCount).toBe(2100000);
    expect(movieSchema.review['@type']).toBe('Review');
    expect(movieSchema.trailer.embedUrl).toBe('https://www.youtube.com/embed/vKQi3bBA1y8');
    expect(movieSchema.trailer.uploadDate).toBe('2013-02-28T18:10:00Z');

    const fallbackDateJsonLd = buildMovieJsonLd({
      movie,
      imdbId: 'tt0133093',
      trailerId: 'vKQi3bBA1y8',
      sentiment,
    });
    const fallbackMovieSchema = fallbackDateJsonLd['@graph'][0] as Record<string, any>;
    expect(fallbackMovieSchema.trailer.uploadDate).toBe('1999-03-31T00:00:00Z');

    const faqSchema = jsonLd['@graph'][2] as Record<string, any>;
    expect(faqSchema['@type']).toBe('FAQPage');
    expect(faqSchema.mainEntity).toHaveLength(4);
  });

  it('allows all crawlers in robots.txt while protecting private wishlist and search permutations', () => {
    const config = robots();
    expect(config.sitemap).toBe('https://movie-insights-seven.vercel.app/sitemap.xml');
    expect(Array.isArray(config.rules)).toBe(true);
    const rules = config.rules as Array<{ userAgent: string | string[]; allow?: string | string[]; disallow?: string | string[] }>;
    expect(rules[0].userAgent).toBe('*');
    expect(rules[0].allow).toBe('/');
    expect(rules[0].disallow).toEqual(['/wishlist', '/*?q=*']);
  });
});

