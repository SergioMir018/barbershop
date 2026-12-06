import { contentStore } from '../../../../lib/content-store.ts';

export const runtime = 'nodejs';

export async function GET(_request: Request, context: { params: Promise<{ version: string }> }) {
  const { version } = await context.params;
  const value = Number(version);
  if (!Number.isSafeInteger(value) || value < 1) return new Response(null, { status: 404 });
  const image = await contentStore().cover(value);
  if (!image) {
    return new Response(null, { status: 307, headers: { Location: '/portada.webp', 'Cache-Control': 'no-store' } });
  }
  return new Response(Uint8Array.from(image), {
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
