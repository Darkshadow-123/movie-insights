const RAW_SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  'https://movie-insights-seven.vercel.app';

export const SITE_URL = RAW_SITE_URL.replace(/\/+$/, '');
export const SITE_NAME = 'Brew AI Movie Insights';
export const SITE_SHORT_NAME = 'Brew';
export const SITE_DESCRIPTION =
  'Discover movies with IMDb ratings, full cast profiles, official trailers, YouTube viewer reactions, and AI-powered audience sentiment analysis.';

export function absoluteUrl(path: string = '/'): string {
  if (!path || path === '/') return SITE_URL;
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

const CRAWLER_UA_PATTERN =
  /googlebot|bingbot|slurp|duckduckbot|baiduspider|yandexbot|sogou|exabot|facebot|facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegrambot|slackbot|discordbot|applebot|oai-searchbot|chatgpt-user|gptbot|perplexitybot|claude-searchbot|claudebot|anthropic-ai|google-extended|bytespider|ccbot|cohere-ai|meta-externalagent/i;

export function isCrawlerUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent) return false;
  return CRAWLER_UA_PATTERN.test(userAgent);
}

export function splitCsvList(value: string | undefined | null): string[] {
  if (!value || value === 'N/A') return [];
  return value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0 && item !== 'N/A');
}

export function parseIsoDuration(runtime: string | undefined | null): string | undefined {
  if (!runtime || runtime === 'N/A') return undefined;
  const match = runtime.match(/(\d+)\s*min/i);
  if (!match) return undefined;
  const minutes = parseInt(match[1], 10);
  if (!Number.isFinite(minutes) || minutes <= 0) return undefined;
  return `PT${minutes}M`;
}

const MONTH_MAP: Record<string, string> = {
  jan: '01',
  feb: '02',
  mar: '03',
  apr: '04',
  may: '05',
  jun: '06',
  jul: '07',
  aug: '08',
  sep: '09',
  oct: '10',
  nov: '11',
  dec: '12',
};

export function parseIsoDate(
  released: string | undefined | null,
  year?: string | undefined | null
): string | undefined {
  if (released && released !== 'N/A') {
    const trimmed = released.trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
      return trimmed.slice(0, 10);
    }

    const omdbMatch = trimmed.match(/^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/);
    if (omdbMatch) {
      const day = omdbMatch[1].padStart(2, '0');
      const month = MONTH_MAP[omdbMatch[2].toLowerCase()];
      const yr = omdbMatch[3];
      if (month) {
        return `${yr}-${month}-${day}`;
      }
    }

    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      const yr = parsed.getFullYear();
      const month = String(parsed.getMonth() + 1).padStart(2, '0');
      const day = String(parsed.getDate()).padStart(2, '0');
      return `${yr}-${month}-${day}`;
    }
  }
  if (year && year !== 'N/A') {
    const yearMatch = year.match(/\d{4}/);
    if (yearMatch) return yearMatch[0];
  }
  return undefined;
}

export function parseRatingCount(votes: string | undefined | null): number | undefined {
  if (!votes || votes === 'N/A') return undefined;
  const numeric = parseInt(votes.replace(/,/g, ''), 10);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : undefined;
}

