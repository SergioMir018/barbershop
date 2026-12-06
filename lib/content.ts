export const MAX_SERVICES = 16;
export const MAX_COVER_BYTES = 4 * 1024 * 1024;
export const MAX_ADDRESS_LENGTH = 240;
export const DEFAULT_WHATSAPP_MESSAGE = 'Hola, quisiera consultar disponibilidad para un corte';

export type Service = { name: string; description: string };
export type SiteContent = {
  name: string;
  headline: string;
  intro: string;
  services: Service[];
  address: string;
  hours: string;
  instagram: string;
  facebook: string;
  whatsapp: string;
  whatsappMessage: string;
};

export const defaultContent: SiteContent = {
  name: 'Barbería La Esquina',
  headline: 'Un buen corte cambia el día.',
  intro: 'Cortes clásicos, degradados y barba a tu estilo. Tómate un respiro, siéntate en la silla y deja el resto en nuestras manos.',
  services: [
    { name: 'Corte clásico', description: 'Tijera y máquina para un corte que se adapta a tu pelo y a tu rutina.' },
    { name: 'Degradado', description: 'Una transición limpia, con el largo y el acabado que prefieras.' },
    { name: 'Arreglo de barba', description: 'Perfilado y recorte para darle forma a la barba y definir el contorno.' },
  ],
  address: '',
  hours: 'Lunes a sábado\n9:00 a. m. – 5:00 p. m.\nDomingo cerrado',
  instagram: '',
  facebook: '',
  whatsapp: '',
  whatsappMessage: DEFAULT_WHATSAPP_MESSAGE,
};

export class ContentError extends Error {
  readonly field: string;

  constructor(field: string, message: string) {
    super(message);
    this.name = 'ContentError';
    this.field = field;
  }
}

function record(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new ContentError('', 'Revisa los datos e inténtalo de nuevo.');
  }
  return input as Record<string, unknown>;
}

function field(input: unknown, key: string, label: string, max: number, required = false) {
  const value = typeof input === 'string' ? input.trim() : '';
  if (required && !value) throw new ContentError(key, `Completa ${label}.`);
  if (value.length > max) throw new ContentError(key, `${label} admite hasta ${max} caracteres.`);
  return value;
}

function socialUrl(input: unknown, network: 'Instagram' | 'Facebook', hosts: string[]) {
  const key = network.toLowerCase();
  const value = field(input, key, `el enlace de ${network}`, 300);
  if (!value) return '';
  const url = URL.canParse(value) ? new URL(value) : null;
  if (!url || url.protocol !== 'https:' || !hosts.includes(url.hostname) || url.username || url.password || url.port || url.pathname === '/') {
    throw new ContentError(key, `Introduce un enlace HTTPS a un perfil de ${network}.`);
  }
  url.hash = '';
  return url.href;
}

export function parseContent(input: unknown): SiteContent {
  const data = record(input);
  const name = field(data.name, 'name', 'el nombre de la barbería', 64, true);
  const headline = field(data.headline, 'headline', 'el título de la portada', 96, true);
  const intro = field(data.intro, 'intro', 'la presentación', 360, true);
  if (!Array.isArray(data.services) || data.services.length < 1 || data.services.length > MAX_SERVICES) {
    throw new ContentError('services', `Incluye entre 1 y ${MAX_SERVICES} servicios.`);
  }
  const services = data.services.map((service, index) => {
    const item = record(service);
    return {
      name: field(item.name, `service-${index}-name`, `el nombre del servicio ${index + 1}`, 72, true),
      description: field(item.description, `service-${index}-description`, `la descripción del servicio ${index + 1}`, 240, true),
    };
  });
  const phone = field(data.whatsapp, 'whatsapp', 'el número de WhatsApp', 30);
  const whatsapp = normalizeWhatsAppNumber(phone);
  if (phone && !whatsapp) {
    throw new ContentError('whatsapp', 'Introduce el número de WhatsApp con el código de país.');
  }
  return {
    name,
    headline,
    intro,
    services,
    address: field(data.address, 'address', 'la dirección', MAX_ADDRESS_LENGTH),
    hours: field(data.hours, 'hours', 'el horario', 180),
    instagram: socialUrl(data.instagram, 'Instagram', ['instagram.com', 'www.instagram.com']),
    facebook: socialUrl(data.facebook, 'Facebook', ['facebook.com', 'www.facebook.com', 'm.facebook.com', 'fb.com', 'fb.me']),
    whatsapp: whatsapp ?? '',
    whatsappMessage: field(data.whatsappMessage, 'whatsappMessage', 'el mensaje de WhatsApp', 300) || DEFAULT_WHATSAPP_MESSAGE,
  };
}

export function normalizeWhatsAppNumber(value: string) {
  const number = value.replace(/[\s()-]/g, '').replace(/^\+/, '');
  return /^[1-9]\d{6,14}$/.test(number) ? number : null;
}

export function directionsLink(destination: string) {
  if (!destination) return null;
  const url = new URL('https://www.google.com/maps/dir/');
  url.searchParams.set('api', '1');
  url.searchParams.set('destination', destination);
  return url.href;
}

export function locationLinks(address: string, coordinates?: string) {
  const destination = coordinates ?? address;
  if (!destination) return { directions: null, pin: null, embed: null };
  const directions = directionsLink(destination);
  const embed = new URL('https://www.google.com/maps');
  embed.search = new URLSearchParams({ q: destination, hl: 'es', z: '17', output: 'embed' }).toString();
  if (!coordinates) return { directions, pin: null, embed: embed.href };
  const url = new URL('https://www.google.com/maps/search/');
  url.searchParams.set('api', '1');
  url.searchParams.set('query', coordinates);
  return { directions, pin: url.href, embed: embed.href };
}

export function whatsAppLink(content: Pick<SiteContent, 'whatsapp' | 'whatsappMessage'>) {
  if (!content.whatsapp) return null;
  return `https://wa.me/${content.whatsapp}?text=${encodeURIComponent(content.whatsappMessage)}`;
}

export function socialLinks(content: SiteContent) {
  return ([
    { name: 'Instagram', href: content.instagram },
    { name: 'Facebook', href: content.facebook },
    { name: 'WhatsApp', href: whatsAppLink(content) ?? '' },
  ] as const).filter(({ href }) => href);
}
