import type { Metadata } from 'next';
import './globals.css';
import { Navbar } from './components/layout/Navbar';
import { SITE_URL, SITE_NAME, SITE_DESCRIPTION } from './lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    'movie insights',
    'AI movie reviews',
    'movie sentiment analysis',
    'IMDb ratings',
    'movie trailers',
    'film cast',
    'YouTube trailer reactions',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  verification: {
    google: 'TxPxUT07BsN5Rc0z4WIlusJFZpmSFZU0Nphy7WHorwM',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&family=DM+Sans:wght@400;500;600&display=swap"
        />
      </head>
      <body suppressHydrationWarning>
        <Navbar />
        <main style={{ minHeight: '100vh', padding: "26px" }}>
          {children}
        </main>
        <footer className="footer">
          <div className="container">
            <p>Powered by OMDb API</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
