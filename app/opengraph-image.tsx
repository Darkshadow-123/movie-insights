import { ImageResponse } from 'next/og';

export const alt = 'Brew - AI Movie Insights';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: '#050505',
          color: '#ffffff',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              background: '#ffffff',
              color: '#000000',
              fontWeight: 700,
              fontSize: '24px',
              padding: '8px 18px',
              borderRadius: '10px',
            }}
          >
            Brew
          </div>
          <span style={{ fontSize: '26px', color: '#a3a3a3', fontWeight: 600 }}>
            AI Movie Insights
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '920px' }}>
          <div style={{ fontSize: '64px', fontWeight: 700, lineHeight: 1.1 }}>
            AI-Powered Movie Sentiment, Ratings &amp; Cast
          </div>
          <div style={{ fontSize: '28px', color: '#a3a3a3', lineHeight: 1.4 }}>
            Explore IMDb scores, official trailers, YouTube viewer reactions, and Gemini sentiment breakdowns.
          </div>
        </div>

        <div style={{ fontSize: '22px', color: '#737373' }}>
          movie-insights-seven.vercel.app
        </div>
      </div>
    ),
    size
  );
}

