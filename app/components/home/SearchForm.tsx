"use client";

import { useRouter, useSearchParams } from 'next/navigation';
import { MovieSearchBox } from '../common/MovieSearchBox';

export function SearchForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';

  const handleSubmitQuery = (trimmedQuery: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('q', trimmedQuery);
    params.delete('page'); // Reset pagination
    router.push(`/?${params.toString()}`);
  };

  return (
    <MovieSearchBox
      id="search"
      initialQuery={initialQuery}
      onSubmitQuery={handleSubmitQuery}
      containerClassName="home-search-container"
      formClassName="home-search-form"
      inputClassName="home-search-input"
      buttonClassName="home-search-btn"
    />
  );
}
