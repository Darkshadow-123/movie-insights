import { ImageResponse } from 'next/og';
import { getMovieById } from '@/app/lib';
import { splitCsvList } from '@/app/lib/site';

export const alt = 'Movie Insights Preview';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

async function fetchPosterDataUri(url: string): Promise<string | null> {
  if (!url || url === 'N/A' || !url.startsWith('http')) return null;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!res.ok) return null;
    const mime = res.headers.get('content-type') || '';
    if (!mime.startsWith('image/jpeg') && !mime.startsWith('image/png')) {
      return null;
    }
    const buffer = await res.arrayBuffer();
    const base64 = Buffer.from(buffer).toString('base64');
    return `data:${mime};base64,${base64}`;
  } catch {
    return null;
  }
}

export default async function MovieOpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: imdbId } = await params;

  const movie = /^tt\d{7,8}$/.test(imdbId) ? await getMovieById(imdbId) : null;
  const isValid = Boolean(movie && movie.Response !== 'False');

  const title = isValid && movie?.Title ? movie.Title : 'Movie Insights';
  const year = isValid && movie?.Year && movie.Year !== 'N/A' ? movie.Year : '';
  const rating =
    isValid && movie?.imdbRating && movie.imdbRating !== 'N/A'
      ? `${movie.imdbRating}/10 IMDb`
      : '';
  const runtime =
    isValid && movie?.Runtime && movie.Runtime !== 'N/A' ? movie.Runtime : '';
  const genres = isValid ? splitCsvList(movie?.Genre).slice(0, 3) : [];
  const posterDataUri =
    isValid && movie?.Poster ? await fetchPosterDataUri(movie.Poster) : null;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          gap: '48px',
          padding: '56px 64px',
          background: '#050505',
          color: '#ffffff',
          fontFamily: 'sans-serif',
        }}
      >
        {posterDataUri && (
          <img
            src={posterDataUri}
            alt={title}
            width={320}
            height={480}
            style={{
              width: '320px',
              height: '480px',
              objectFit: 'cover',
              borderRadius: '16px',
              border: '1px solid rgba(255,255,255,0.12)',
              alignSelf: 'center',
            }}
          />
        )}

        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                background: '#ffffff',
                color: '#000000',
                fontWeight: 700,
                fontSize: '20px',
                padding: '6px 14px',
                borderRadius: '8px',
              }}
            >
              Brew
            </div>
            <span style={{ fontSize: '22px', color: '#a3a3a3', fontWeight: 600 }}>
              AI Movie Insights
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div style={{ fontSize: '54px', fontWeight: 700, lineHeight: 1.1 }}>
              {title}
              {year ? ` (${year})` : ''}
            </div>

            <div style={{ display: 'flex', gap: '18px', fontSize: '24px', color: '#cccccc' }}>
              {rating && <span>★ {rating}</span>}
              {rating && runtime && <span>•</span>}
              {runtime && <span>{runtime}</span>}
            </div>

            {genres.length > 0 && (
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                {genres.map((g) => (
                  <div
                    key={g}
                    style={{
                      padding: '8px 18px',
                      borderRadius: '999px',
                      background: '#121212',
                      border: '1px solid #262626',
                      fontSize: '20px',
                      color: '#a3a3a3',
                    }}
                  >
                    {g}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ fontSize: '20px', color: '#737373' }}>
            Cast • Official Trailer • AI Audience Sentiment
          </div>
        </div>
      </div>
    ),
    size
  );
}

