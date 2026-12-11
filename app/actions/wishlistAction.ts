'use server';

import { revalidatePath } from 'next/cache';
import { getOrCreateAnonId, getAnonId } from '../lib/identity';
import { addToWishlist, removeFromWishlist, getWishlistWithMeta } from '../lib/wishlistStore';
import { getMovieBasicData } from '../lib/omdbClient';
import { MovieSummary } from '../types';

export async function toggleWishlist(movie: MovieSummary, isCurrentlySaved: boolean): Promise<void> {
  if (!movie || !/^tt\d{7,8}$/.test(movie.imdbId)) {
    throw new Error('Invalid movie');
  }

  const safeMovie: MovieSummary = {
    imdbId: movie.imdbId,
    watchmodeId: Number.isFinite(movie.watchmodeId) ? movie.watchmodeId : 0,
    title:
      typeof movie.title === 'string' && movie.title.trim()
        ? movie.title.trim().slice(0, 200)
        : 'Unknown',
    year: movie.year != null ? String(movie.year).slice(0, 20) : null,
    type:
      typeof movie.type === 'string' && movie.type.trim()
        ? movie.type.trim().slice(0, 40)
        : 'movie',
  };

  const anonId = await getOrCreateAnonId();

  if (isCurrentlySaved) {
    await removeFromWishlist(anonId, safeMovie.imdbId);
  } else {
    await addToWishlist(anonId, safeMovie);
  }

  // Revalidate the wishlist path so UI updates automatically for server components
  revalidatePath('/wishlist');
}

export async function getWishlistMovies(): Promise<{
  data: MovieSummary[] | null;
  status: string;
  partialDataWarning?: boolean;
}> {
  try {
    const anonId = await getAnonId();
    if (!anonId) {
      return { data: [], status: 'success' };
    }
    const wishlistMeta = await getWishlistWithMeta(anonId);
    
    if (wishlistMeta.length === 0) {
      return { data: [], status: 'success' };
    }
    
    let quotaExceededCount = 0;
    
    // Fetch live posters in parallel for the wishlist movies
    const enriched = await Promise.all(
      wishlistMeta.map(async (movie) => {
        if (movie.imdbId) {
          const basicData = await getMovieBasicData(movie.imdbId);
          movie.poster = basicData.poster;
          movie.rating = basicData.rating || undefined;
          movie.votes = basicData.votes || undefined;
          movie.runtime = basicData.runtime || undefined;
          
          if (basicData.status === 'quota_exceeded') {
            quotaExceededCount++;
          }
        }
        return movie;
      })
    );
    
    return {
      data: enriched,
      status: 'success',
      partialDataWarning: quotaExceededCount > 0
    };
  } catch (err) {
    console.error('Error fetching wishlist movies:', err);
    return { data: null, status: 'error' };
  }
}
