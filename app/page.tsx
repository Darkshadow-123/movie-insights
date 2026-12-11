import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SearchForm } from "./components/home/SearchForm";
import { MovieGrid } from "./components/movie/MovieGrid";
import { MovieGridSkeleton } from "./components/movie/MovieGridSkeleton";
import { FilterBar } from "./components/home/FilterBar";
import { Pagination } from "./components/common/Pagination";
import { QuotaWarning } from "./components/common/QuotaWarning";
import { JsonLd } from "./components/common/JsonLd";
import { browseMovies, searchMoviesByTitle, getGenreList } from "./actions/discoverAction";
import { getAnonId } from "./lib/identity";
import { getWishlistIds } from "./lib/wishlistStore";
import { parsePageParam, parseSortParam } from "./lib/queryParams";
import { absoluteUrl, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "./lib/site";

type PageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const searchParams = await props.searchParams;
  const query = typeof searchParams.q === 'string' ? searchParams.q.trim() : '';
  const genre =
    typeof searchParams.genre === 'string' && /^\d+$/.test(searchParams.genre.trim())
      ? searchParams.genre.trim()
      : '';
  const page = parsePageParam(searchParams.page);

  if (query) {
    return {
      title: `Search results for "${query}"`,
      description: `Browse movie search results for "${query}" with IMDb scores, cast, trailers, and AI sentiment insights.`,
      alternates: { canonical: '/' },
      robots: { index: false, follow: true },
    };
  }

  if (genre) {
    const genresRes = await getGenreList();
    const genreName =
      genresRes.status === 'success' && genresRes.data
        ? genresRes.data.find((g) => g.id.toString() === genre)?.name
        : null;
    const title = genreName ? `Top ${genreName} Movies` : 'Browse Movies by Genre';
    const description = genreName
      ? `Explore the most popular ${genreName.toLowerCase()} movies with IMDb ratings, trailers, cast info, and AI audience sentiment analysis.`
      : SITE_DESCRIPTION;
    const canonical = page > 1 ? `/?genre=${genre}&page=${page}` : `/?genre=${genre}`;
    return {
      title: page > 1 ? `${title} — Page ${page}` : title,
      description,
      alternates: { canonical },
    };
  }

  if (page > 1) {
    return {
      title: `Global Audience Favorites — Page ${page}`,
      description: SITE_DESCRIPTION,
      alternates: { canonical: `/?page=${page}` },
    };
  }

  return {
    title: { absolute: SITE_NAME },
    description: SITE_DESCRIPTION,
    alternates: { canonical: '/' },
  };
}

export default async function Home(props: PageProps) {
  const searchParams = await props.searchParams;

  const query = typeof searchParams.q === 'string' ? searchParams.q : '';
  const genre =
    typeof searchParams.genre === 'string' && /^\d+$/.test(searchParams.genre.trim())
      ? searchParams.genre.trim()
      : '';
  const sortBy = parseSortParam(searchParams.sort);
  const page = parsePageParam(searchParams.page);

  // Fetch Genres
  const genresRes = await getGenreList();
  const genres = genresRes.status === 'success' && genresRes.data ? genresRes.data : [];
  const genreName = genre ? genres.find((g: any) => g.id.toString() === genre)?.name : null;

  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}#website`,
        name: SITE_NAME,
        url: SITE_URL,
        description: SITE_DESCRIPTION,
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${SITE_URL}/?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}#organization`,
        name: SITE_NAME,
        url: SITE_URL,
      },
    ],
  };

  return (
    <div className="home-page" style={{ justifyContent: 'flex-start', paddingTop: '40px' }}>
      <JsonLd data={websiteJsonLd} />
      <div className="container">
        <div className="home-logo" style={{ justifyContent: 'center' }}>
          <span className="home-logo-icon">Brew</span>
          <span className="home-logo-text">AI Movie Insights</span>
        </div>

        <h1 className="home-headline" style={{ textAlign: 'center' }}>
          Discover Your<br />Favorite Movies
        </h1>

        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '48px' }}>
          <SearchForm />
        </div>

        {/* Always show FilterBar so user can sort search results, though genres won't affect search */}
        <FilterBar genres={genres} />

        <Suspense key={`${query}-${genre}-${sortBy}-${page}`} fallback={<MovieGridSkeleton />}>
          <MovieContent query={query} genre={genre} genreName={genreName} sortBy={sortBy} page={page} />
        </Suspense>
      </div>
    </div>
  );
}

async function MovieContent({ query, genre, genreName, sortBy, page }: any) {
  let movies: any[] = [];
  let status = '';
  let errorMessage = '';
  let totalPages = 1;
  let partialDataWarning = false;
  let savedMovieIds = new Set<string>();

  const anonId = await getAnonId();
  if (anonId) {
    const ids = await getWishlistIds(anonId);
    savedMovieIds = new Set(ids);
  }

  if (query) {
    const searchRes = await searchMoviesByTitle(query, sortBy);
    status = searchRes.status;
    movies = searchRes.data || [];
    errorMessage = searchRes.message || '';
    partialDataWarning = searchRes.partialDataWarning || false;
  } else {
    const browseRes = await browseMovies({
      genres: genre || undefined,
      sortBy: sortBy,
      page: page,
      limit: 20
    });
    status = browseRes.status;
    movies = browseRes.data || [];
    totalPages = browseRes.totalPages || 1;
    errorMessage = browseRes.message || '';
    partialDataWarning = browseRes.partialDataWarning || false;
  }

  return (
    <>
      {status === 'success' ? (
        <>
          {query && (
            <h2 className="section-title" style={{ marginBottom: '24px' }}>
              Search Results for &quot;{query}&quot;
            </h2>
          )}

          {!query && genreName && (
            <div style={{ marginBottom: '24px' }}>
              <h2 className="section-title" style={{ marginBottom: '8px' }}>
                Top {genreName} Movies
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '15px' }}>
                The most popular {genreName.toLowerCase()} titles across global streaming platforms.
              </p>
            </div>
          )}

          {!query && !genre && (
            <div style={{ marginBottom: '24px' }}>
              <h2 className="section-title" style={{ marginBottom: '8px' }}>
                Global Audience Favorites
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '15px', maxWidth: '800px', lineHeight: '1.5' }}>
                Discover movies across the global database, ordered from highest popularity percentile to lowest. Watchmode calculates this metric internally based on global audience size and demand across all streaming platforms.
              </p>
            </div>
          )}

          <QuotaWarning show={partialDataWarning} />
          {movies.length > 0 && (
            <JsonLd
              data={{
                '@context': 'https://schema.org',
                '@type': 'ItemList',
                itemListElement: movies.map((m, index) => ({
                  '@type': 'ListItem',
                  position: index + 1,
                  name: m.title,
                  url: absoluteUrl(`/movies/${m.imdbId}`),
                })),
              }}
            />
          )}
          <MovieGrid movies={movies} savedMovieIds={savedMovieIds} />
          {!query && totalPages > 1 && (
            <Pagination currentPage={page} totalPages={totalPages} />
          )}
        </>
      ) : (
        <div className="error-card">
          <div className="error-icon">⚠️</div>
          <h3 className="error-title">Oops!</h3>
          <p className="error-message">{errorMessage || 'Something went wrong while fetching movies.'}</p>
        </div>
      )}
    </>
  );
}
