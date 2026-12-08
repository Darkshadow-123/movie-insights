"use client";  
   
import { useCallback, useState } from 'react';
import Image from 'next/image';
import { MovieData, CastData, YouTubeStatus, SentimentData, TrailerComments as TrailerCommentsType } from "@/app/types";  
import { Tabs, TrailerPlayer, YouTubeStatusBanner, TrailerComments } from "@/app/components";  
import { CastTabContent } from './CastTabContent';
import { SentimentCardClient } from './SentimentCardClient';
import { WishlistToggle } from '@/app/components/common/WishlistToggle';
import { buildMovieFaqs } from '@/app/lib/movieSchema';

interface MovieDetailsClientProps {
  movie: MovieData;
  imdbId: string;
  isSaved?: boolean;
  trailerId: string | null;
  youtubeStatus?: YouTubeStatus;
  youtubeMessage?: string;
  trailerComments: TrailerCommentsType | null;
  initialCast?: CastData | null;
  initialSentiment?: SentimentData | null;
  initialIsFallback?: boolean;
}

export function MovieDetailsClient({
  movie,
  imdbId,
  isSaved = false,
  trailerId,
  youtubeStatus,
  youtubeMessage,
  trailerComments,
  initialCast = null,
  initialSentiment = null,
  initialIsFallback = false,
}: MovieDetailsClientProps) {  
  // Cast data is hydrated from SSR when available or fetched lazily by CastTabContent
  // when opened, and lifted here so switching tabs away and back doesn't refetch.
  const [castData, setCastData] = useState<CastData | null>(initialCast);
  const [sentiment, setSentiment] = useState<SentimentData | null>(initialSentiment);

  const handleSentimentLoaded = useCallback((data: SentimentData) => {
    setSentiment(data);
  }, []);

  const renderStars = (rating: number) => {  
    const full = Math.floor(rating / 2);  
    const half = rating % 2 >= 1;  
    const empty = 5 - full - (half ? 1 : 0);  
    return (  
      <>  
        {"★".repeat(full)}  
        {half && "½"}  
        {"☆".repeat(empty)}  
      </>  
    );  
  };  

  const genres = movie.Genre ? movie.Genre.split(", ").slice(0, 4) : [];
  const faqs = buildMovieFaqs(movie, sentiment);
  const keyFacts = [
    { label: 'Director', value: movie.Director },
    { label: 'Starring', value: movie.Actors },
    { label: 'Released', value: movie.Released },
    { label: 'Rated', value: movie.Rated },
    { label: 'Runtime', value: movie.Runtime },
    { label: 'Language', value: movie.Language },
  ].filter((fact) => fact.value && fact.value !== 'N/A');

  return (
    <article className="movie-info-section">
      <div className="container">
        <div className="movie-header-wrapper">
          <div className="movie-details">
            <h1 className="movie-title-large">{movie.Title}</h1>

            <div className="movie-meta-row">
              <div className="movie-rating">
                <span className="rating-stars-large">
                  {renderStars(parseFloat(movie.imdbRating) || 0)}
                </span>
                <span className="rating-value-large">
                  {movie.imdbRating}/10
                </span>
                <span className="rating-votes">({movie.imdbVotes} votes)</span>
              </div>
              <span className="movie-year-runtime">
                {movie.Year} • {movie.Runtime}
              </span>
            </div>
          </div>
          <div className="movie-poster-large relative">
            <WishlistToggle 
              movie={{
                imdbId: imdbId,
                watchmodeId: 0,
                title: movie.Title || '',
                year: movie.Year || '',
                type: 'movie',
                poster: movie.Poster !== "N/A" ? movie.Poster : undefined,
                rating: movie.imdbRating,
                votes: movie.imdbVotes,
                runtime: movie.Runtime
              }}
              isSaved={isSaved}
            />
            {movie.Poster && movie.Poster !== "N/A" && movie.Poster.startsWith("http") ? (
              <Image 
                src={movie.Poster} 
                alt={`${movie.Title}${movie.Year ? ` (${movie.Year})` : ''} official movie poster`} 
                fill
                sizes="(max-width: 900px) 120px, 280px"
                className="object-cover"
                priority
              />
            ) : (
              <div className="poster-placeholder">Movie</div>
            )}
          </div>
          <div className="movie-trailer">
            {trailerId && <TrailerPlayer trailerId={trailerId} title={movie.Title} />}
            <YouTubeStatusBanner status={youtubeStatus} message={youtubeMessage} />
          </div>
        </div>

        <div>
          <div className="movie-genres">
            {genres.map((genre, i) => (
              <span key={i} className="genre-tag-new">
                {genre}
              </span>
            ))}
          </div>

          <p className="movie-plot">{movie.Plot}</p>

          {keyFacts.length > 0 && (
            <dl className="movie-facts-grid" aria-label="Movie key facts">
              {keyFacts.map((fact) => (
                <div key={fact.label} className="movie-fact-item">
                  <dt className="movie-fact-label">{fact.label}</dt>
                  <dd className="movie-fact-value">{fact.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <Tabs
          tabs={[
            {
              id: "reviews",
              label: "Reviews",
              content: (
                <div className="tab-content-reviews">
                  <SentimentCardClient
                    title={movie.Title || ''}
                    plot={movie.Plot || ''}
                    rating={movie.imdbRating || '0'}
                    comments={trailerComments?.comments ?? []}
                    initialSentiment={initialSentiment}
                    initialIsFallback={initialIsFallback}
                    onLoaded={handleSentimentLoaded}
                  />
                  {trailerComments && trailerComments.comments.length > 0 && (
                    <TrailerComments
                      comments={trailerComments.comments}
                      totalCount={trailerComments.totalCount}
                    />
                  )}
                </div>
              ),
            },
            {
              id: "cast",
              label: "Cast",
              content: (
                <div className="tab-content-cast">
                  <CastTabContent
                    imdbId={imdbId}
                    cachedData={castData}
                    onLoaded={setCastData}
                  />
                </div>
              ),
            },
          ]}
        />

        {faqs.length > 0 && (
          <section className="movie-faq-section" aria-labelledby="movie-faq-heading">
            <h2 id="movie-faq-heading" className="section-title">
              Quick Movie Insights &amp; FAQ
            </h2>
            <div className="movie-faq-list">
              {faqs.map((faq) => (
                <div key={faq.question} className="movie-faq-item">
                  <h3 className="movie-faq-question">{faq.question}</h3>
                  <p className="movie-faq-answer">{faq.answer}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}