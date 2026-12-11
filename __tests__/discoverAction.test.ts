jest.mock('../app/lib/watchmodeClient', () => {
  class WatchmodeApiError extends Error {
    status: string;
    constructor(message: string, status = 'error') {
      super(message);
      this.status = status;
    }
  }

  return {
    listTitles: jest.fn(),
    searchTitles: jest.fn(),
    autocompleteSearch: jest.fn(),
    getGenres: jest.fn(),
    WatchmodeApiError,
  };
});

jest.mock('../app/lib/omdbClient', () => ({
  getPosterUrl: jest.fn(),
  getMovieBasicData: jest.fn(),
}));

import {
  autocompleteSearch,
  listTitles,
  searchTitles,
} from '../app/lib/watchmodeClient';
import { getMovieBasicData } from '../app/lib/omdbClient';
import {
  browseMovies,
  getAutocompleteSuggestions,
  searchMoviesByTitle,
} from '../app/actions/discoverAction';

const mockedListTitles = listTitles as jest.Mock;
const mockedSearchTitles = searchTitles as jest.Mock;
const mockedAutocomplete = autocompleteSearch as jest.Mock;
const mockedBasicData = getMovieBasicData as jest.Mock;

describe('discoverAction dead-link filtering & param sanitization', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedBasicData.mockResolvedValue({
      poster: 'https://example.com/poster.jpg',
      rating: '8.5',
      votes: '100,000',
      runtime: '120 min',
      status: 'ok',
    });
  });

  it('filters out titles missing imdb_id in browseMovies and clamps invalid page/sort', async () => {
    mockedListTitles.mockResolvedValueOnce({
      page: 1,
      total_pages: 5,
      titles: [
        { id: 1, title: 'Valid Movie', year: 2024, imdb_id: 'tt1234567', type: 'movie' },
        { id: 2, title: 'Missing IMDb', year: 2024, imdb_id: '', type: 'movie' },
        { id: 3, title: 'Null IMDb', year: 2024, imdb_id: null, type: 'movie' },
        { id: 4, title: 'Whitespace IMDb', year: 2024, imdb_id: '   ', type: 'movie' },
      ],
    });

    const result = await browseMovies({
      page: -5,
      sortBy: 'malicious_sort',
    });

    expect(mockedListTitles).toHaveBeenCalledWith({
      page: 1,
      sortBy: 'popularity_desc',
    });
    expect(result.status).toBe('success');
    expect(result.data).toHaveLength(1);
    expect(result.data?.[0].imdbId).toBe('tt1234567');
  });

  it('filters out titles missing imdb_id in searchMoviesByTitle', async () => {
    mockedSearchTitles.mockResolvedValueOnce({
      title_results: [
        { id: 10, name: 'The Matrix', year: 1999, imdb_id: 'tt0133093', type: 'movie' },
        { id: 11, name: 'Dead Link Movie', year: 2020, imdb_id: '', type: 'movie' },
      ],
    });

    const result = await searchMoviesByTitle('Matrix', 'invalid_sort');
    expect(result.status).toBe('success');
    expect(result.data).toHaveLength(1);
    expect(result.data?.[0].title).toBe('The Matrix');
  });

  it('filters out suggestions missing imdb_id in getAutocompleteSuggestions', async () => {
    mockedAutocomplete.mockResolvedValueOnce({
      results: [
        { id: 20, name: 'Inception', year: 2010, imdb_id: 'tt1375666', type: 'movie', image_url: null },
        { id: 21, name: 'Orphan Entry', year: 2021, imdb_id: undefined, type: 'movie', image_url: null },
      ],
    });

    const result = await getAutocompleteSuggestions('Inception');
    expect(result.status).toBe('success');
    expect(result.data).toHaveLength(1);
    expect(result.data?.[0].imdbId).toBe('tt1375666');
  });
});

