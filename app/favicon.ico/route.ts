import { createBrewIcon } from '../lib/brandIcon';

export const revalidate = 86400;

export async function GET() {
  const icon = createBrewIcon();
  const bytes = await icon.arrayBuffer();

  return new Response(bytes, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=86400, immutable',
    },
  });
}
