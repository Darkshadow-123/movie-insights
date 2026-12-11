jest.mock('next/cache', () => ({
  unstable_cache: (fn: (...args: any[]) => any) => fn,
}));

jest.mock('../app/lib/config', () => ({
  config: {
    omdb: {
      apiKey: 'test-omdb-key',
      baseUrl: 'https://www.omdbapi.com/',
    },
  },
}));

import { getMovieBasicData } from '../app/lib/omdbClient';

describe('omdbClient getMovieBasicData', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it('maps valid OMDb response to status "ok" and normalizes N/A fields', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        Response: 'True',
        Poster: 'https://m.media-amazon.com/poster.jpg',
        imdbRating: '8.7',
        imdbVotes: '2,100,000',
        Runtime: 'N/A',
      }),
    });

    const result = await getMovieBasicData('tt0133093');
    expect(result).toEqual({
      poster: 'https://m.media-amazon.com/poster.jpg',
      rating: '8.7',
      votes: '2,100,000',
      runtime: null,
      status: 'ok',
    });
  });

  it('maps OMDb "Movie not found!" response to status "not_found"', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        Response: 'False',
        Error: 'Movie not found!',
      }),
    });

    const result = await getMovieBasicData('tt9999999');
    expect(result).toEqual({
      poster: null,
      rating: null,
      votes: null,
      runtime: null,
      status: 'not_found',
    });
  });

  it('maps HTTP 429 and OMDb limit errors to status "quota_exceeded"', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 429,
    });

    await expect(getMovieBasicData('tt0133093')).resolves.toEqual({
      poster: null,
      rating: null,
      votes: null,
      runtime: null,
      status: 'quota_exceeded',
    });

    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        Response: 'False',
        Error: 'Request limit reached!',
      }),
    });

    await expect(getMovieBasicData('tt0133093')).resolves.toEqual({
      poster: null,
      rating: null,
      votes: null,
      runtime: null,
      status: 'quota_exceeded',
    });
  });
});

