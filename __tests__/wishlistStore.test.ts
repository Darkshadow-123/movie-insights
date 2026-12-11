jest.mock('../app/lib/redis', () => ({
  redis: {
    zscore: jest.fn(),
    zcard: jest.fn(),
    zadd: jest.fn(),
    hset: jest.fn(),
    zrem: jest.fn(),
    hdel: jest.fn(),
    zrange: jest.fn(),
    hmget: jest.fn(),
  },
}));

import { redis } from '../app/lib/redis';
import {
  addToWishlist,
  getWishlistIds,
  getWishlistWithMeta,
  isInWishlist,
  MAX_WISHLIST_SIZE,
  removeFromWishlist,
} from '../app/lib/wishlistStore';
import { MovieSummary } from '../app/types';

const mockedRedis = redis as jest.Mocked<typeof redis>;

const sampleMovie: MovieSummary = {
  imdbId: 'tt0133093',
  watchmodeId: 123,
  title: 'The Matrix',
  year: 1999,
  type: 'movie',
};

describe('wishlistStore', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('adds a valid movie to ZSET and HASH with sanitized metadata', async () => {
    mockedRedis.zscore.mockResolvedValue(null);
    mockedRedis.zcard.mockResolvedValue(1);
    mockedRedis.zadd.mockResolvedValue(1 as any);
    mockedRedis.hset.mockResolvedValue(1 as any);

    const longTitle = 'A'.repeat(250);
    await addToWishlist('anon-1', { ...sampleMovie, title: longTitle });

    expect(mockedRedis.zadd).toHaveBeenCalledWith(
      'wishlist:anon-1',
      expect.objectContaining({ member: 'tt0133093', score: expect.any(Number) })
    );
    expect(mockedRedis.hset).toHaveBeenCalledWith('wishlist:anon-1:meta', {
      tt0133093: JSON.stringify({
        title: 'A'.repeat(200),
        year: '1999',
        type: 'movie',
      }),
    });
  });

  it('rejects invalid IMDb IDs', async () => {
    await expect(
      addToWishlist('anon-1', { ...sampleMovie, imdbId: 'not-valid' })
    ).rejects.toThrow('Invalid movie');
    expect(mockedRedis.zadd).not.toHaveBeenCalled();
  });

  it('rejects adding a new movie when wishlist reaches MAX_WISHLIST_SIZE', async () => {
    mockedRedis.zscore.mockResolvedValue(null);
    mockedRedis.zcard.mockResolvedValue(MAX_WISHLIST_SIZE);

    await expect(addToWishlist('anon-1', sampleMovie)).rejects.toThrow('Wishlist is full');
    expect(mockedRedis.zadd).not.toHaveBeenCalled();
  });

  it('allows updating an existing movie even at capacity', async () => {
    mockedRedis.zscore.mockResolvedValue(1700000000000);
    mockedRedis.zcard.mockResolvedValue(MAX_WISHLIST_SIZE);
    mockedRedis.zadd.mockResolvedValue(0 as any);
    mockedRedis.hset.mockResolvedValue(0 as any);

    await expect(addToWishlist('anon-1', sampleMovie)).resolves.toBeUndefined();
    expect(mockedRedis.zadd).toHaveBeenCalledTimes(1);
  });

  it('removes a movie from both ZSET and HASH', async () => {
    mockedRedis.zrem.mockResolvedValue(1);
    mockedRedis.hdel.mockResolvedValue(1);

    await removeFromWishlist('anon-1', 'tt0133093');

    expect(mockedRedis.zrem).toHaveBeenCalledWith('wishlist:anon-1', 'tt0133093');
    expect(mockedRedis.hdel).toHaveBeenCalledWith('wishlist:anon-1:meta', 'tt0133093');
  });

  it('returns wishlist IDs and falls back to empty array on error', async () => {
    mockedRedis.zrange.mockResolvedValueOnce(['tt0133093', 'tt0468569']);
    await expect(getWishlistIds('anon-1')).resolves.toEqual(['tt0133093', 'tt0468569']);

    mockedRedis.zrange.mockRejectedValueOnce(new Error('Redis down'));
    await expect(getWishlistIds('anon-1')).resolves.toEqual([]);
  });

  it('hydrates wishlist items with metadata and handles missing/error states', async () => {
    mockedRedis.zrange.mockResolvedValueOnce(['tt0133093', 'tt0468569']);
    mockedRedis.hmget.mockResolvedValueOnce({
      tt0133093: JSON.stringify({ title: 'The Matrix', year: '1999', type: 'movie' }),
      tt0468569: { title: 'The Dark Knight', year: '2008', type: 'movie' } as any,
    });

    const items = await getWishlistWithMeta('anon-1');
    expect(items).toEqual([
      { imdbId: 'tt0133093', watchmodeId: 0, title: 'The Matrix', year: '1999', type: 'movie' },
      { imdbId: 'tt0468569', watchmodeId: 0, title: 'The Dark Knight', year: '2008', type: 'movie' },
    ]);

    mockedRedis.zrange.mockRejectedValueOnce(new Error('Network error'));
    await expect(getWishlistWithMeta('anon-1')).resolves.toEqual([]);
  });

  it('checks wishlist membership and falls back to false on error', async () => {
    mockedRedis.zscore.mockResolvedValueOnce(1700000000000);
    await expect(isInWishlist('anon-1', 'tt0133093')).resolves.toBe(true);

    mockedRedis.zscore.mockResolvedValueOnce(null);
    await expect(isInWishlist('anon-1', 'tt0133093')).resolves.toBe(false);

    mockedRedis.zscore.mockRejectedValueOnce(new Error('Timeout'));
    await expect(isInWishlist('anon-1', 'tt0133093')).resolves.toBe(false);
  });
});

