import { ImageResponse } from 'next/og';

export function createBrewIcon(size = { width: 32, height: 32 }) {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#050505',
          borderRadius: '8px',
          border: '2px solid #ffffff',
          color: '#ffffff',
          fontSize: '20px',
          fontWeight: 700,
          fontFamily: 'sans-serif',
        }}
      >
        B
      </div>
    ),
    size
  );
}

