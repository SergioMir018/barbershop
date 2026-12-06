import { MAX_ADDRESS_LENGTH, normalizeWhatsAppNumber, type SiteContent } from './content.ts';

export type ContactOverrides = Partial<Pick<SiteContent, 'address' | 'whatsapp'>> & { coordinates?: string };

function parseCoordinates(value: string) {
  const pair = /^([+-]?\d{1,3}(?:\.\d+)?)\s*,\s*([+-]?\d{1,3}(?:\.\d+)?)$/.exec(value.trim());
  if (!pair) return undefined;
  const [, latitude, longitude] = pair;
  if (Math.abs(Number(latitude)) > 90 || Math.abs(Number(longitude)) > 180) return undefined;
  return `${latitude.replace(/^\+/, '')},${longitude.replace(/^\+/, '')}`;
}

export function readContactOverrides(env: Readonly<Record<string, string | undefined>> = process.env): ContactOverrides {
  const address = env.BARBERIA_ADDRESS?.trim();
  return {
    address: address && address.length <= MAX_ADDRESS_LENGTH ? address : undefined,
    coordinates: parseCoordinates(env.BARBERIA_COORDINATES ?? ''),
    whatsapp: normalizeWhatsAppNumber(env.BARBERIA_WHATSAPP ?? '') ?? undefined,
  };
}

export function applyContactOverrides(content: SiteContent, overrides: ContactOverrides): SiteContent {
  return { ...content, address: overrides.address ?? content.address, whatsapp: overrides.whatsapp ?? content.whatsapp };
}
