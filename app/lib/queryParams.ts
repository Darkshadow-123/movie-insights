export const ALLOWED_SORT_OPTIONS = [
  'popularity_desc',
  'popularity_asc',
  'release_date_desc',
  'release_date_asc',
] as const;

export type SortOption = (typeof ALLOWED_SORT_OPTIONS)[number];

export function parsePageParam(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value >= 1 ? value : 1;
  }
  if (typeof value !== 'string') return 1;
  const parsed = Number.parseInt(value.trim(), 10);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
}

export function parseSortParam(value: unknown): SortOption {
  if (
    typeof value === 'string' &&
    (ALLOWED_SORT_OPTIONS as readonly string[]).includes(value)
  ) {
    return value as SortOption;
  }
  return 'popularity_desc';
}

