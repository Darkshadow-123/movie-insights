import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { WishlistToggle } from '../app/components/common/WishlistToggle';
import { MovieCard } from '../app/components/movie/MovieCard';
import { MovieSummary } from '../app/types';

jest.mock('next/link', () => {
  return ({
    children,
    href,
    className,
  }: {
    children: React.ReactNode;
    href: string;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  );
});

const mockToggleWishlist = jest.fn();
jest.mock('../app/actions/wishlistAction', () => ({
  toggleWishlist: (...args: any[]) => mockToggleWishlist(...args),
}));

const movie: MovieSummary = {
  imdbId: 'tt0133093',
  watchmodeId: 123,
  title: 'The Matrix',
  year: 1999,
  type: 'movie',
};

describe('WishlistToggle & MovieCard optimistic undo', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders a semantic button with aria-pressed and re-syncs when isSaved prop changes', () => {
    const { rerender } = render(<WishlistToggle movie={movie} isSaved={false} />);
    const btn = screen.getByRole('button', { name: /add to wishlist/i });
    expect(btn).toHaveAttribute('aria-pressed', 'false');

    rerender(<WishlistToggle movie={movie} isSaved={true} />);
    const updatedBtn = screen.getByRole('button', { name: /remove from wishlist/i });
    expect(updatedBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('restores MovieCard and shows error tooltip if toggleWishlist fails on /wishlist', async () => {
    mockToggleWishlist.mockRejectedValueOnce(new Error('Redis failure'));

    render(<MovieCard movie={movie} isSaved={true} removeOnToggle={true} />);
    expect(screen.getByText('The Matrix')).toBeInTheDocument();

    const btn = screen.getByRole('button', { name: /remove from wishlist/i });
    fireEvent.click(btn);

    // Optimistically hidden while pending (kept mounted so WishlistToggle can report errors)
    expect(screen.getByText('The Matrix')).not.toBeVisible();

    // Restored on failure with Error tooltip visible and aria-pressed reverted
    await waitFor(() => {
      expect(screen.getByText('The Matrix')).toBeVisible();
      expect(screen.getByText('Error')).toBeVisible();
      expect(screen.getByRole('button', { name: /remove from wishlist/i })).toHaveAttribute(
        'aria-pressed',
        'true'
      );
    });
  });
});

