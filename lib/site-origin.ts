export const siteOrigin = new URL(
  process.env.BARBERIA_SITE_URL?.trim() || 'https://barbershop.sergiommirs.workers.dev',
).origin;

export const publicPagePaths = ['/', '/servicios'] as const;
