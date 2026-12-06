'use server';

import { revalidatePath } from 'next/cache';
import { getAdminSession } from '../../lib/admin-session.ts';
import { readContactOverrides } from '../../lib/contact-env.ts';
import { ContentError, MAX_COVER_BYTES, parseContent, type SiteContent } from '../../lib/content.ts';
import { contentStore, type PublishedContent } from '../../lib/content-store.ts';
import { workerBindings } from '../../lib/worker.ts';

export type SaveResult =
  | { ok: true; published: PublishedContent }
  | { ok: false; message: string; field?: string; conflict?: boolean };

function extractContent(form: FormData, saved: SiteContent) {
  const entries = Object.fromEntries(form);
  const overrides = readContactOverrides();
  const serviceNames = form.getAll('serviceName');
  const serviceDescriptions = form.getAll('serviceDescription');
  return parseContent({
    ...entries,
    address: overrides.address ? saved.address : entries.address,
    whatsapp: overrides.whatsapp ? saved.whatsapp : entries.whatsapp,
    services: serviceNames.map((name, index) => ({ name, description: serviceDescriptions[index] })),
  });
}

async function extractCover(form: FormData) {
  const file = form.get('cover');
  if (!(file instanceof File) || !file.size) return form.get('restoreCover') === 'on' ? null : undefined;
  if (file.size > MAX_COVER_BYTES) throw new ContentError('cover', 'Elige una foto de hasta 4 MB.');
  try {
    const worker = workerBindings();
    if (worker) {
      if (!worker.IMAGES) throw new Error('Configura el binding IMAGES de Cloudflare.');
      const images = worker.IMAGES;
      const stream = () => file.stream() as unknown as Parameters<typeof images.info>[0];
      const info = await images.info(stream());
      if (!('width' in info) || !['image/jpeg', 'image/png', 'image/webp'].includes(info.format) || info.width * info.height > 24_000_000) {
        throw new Error('Formato o dimensiones de imagen');
      }
      const result = await images.input(stream())
        .transform({ width: 1800, height: 1500, fit: 'scale-down' })
        .output({ format: 'image/webp', quality: 87, anim: false });
      const response = result.response();
      if (!response.ok) throw new Error('No se pudo optimizar la imagen');
      const bytes = await response.arrayBuffer();
      if (bytes.byteLength > 1_850_000) throw new ContentError('cover', 'Elige una foto más pequeña.');
      return new Uint8Array(bytes);
    }
    const { default: sharp } = await import('sharp');
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 24_000_000 });
    const { format } = await image.metadata();
    if (!format || !['jpeg', 'png', 'webp'].includes(format)) throw new Error('Formato de imagen');
    return await image.rotate().resize(1800, 1500, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 87 }).toBuffer();
  } catch (error) {
    if (error instanceof ContentError) throw error;
    throw new ContentError('cover', 'Elige una imagen JPEG, PNG o WebP que se pueda abrir.');
  }
}

export async function saveContent(form: FormData): Promise<SaveResult> {
  if (!(await getAdminSession())) return { ok: false, message: 'La sesión expiró. Vuelve a iniciar sesión para guardar.' };
  try {
    const revision = Number(form.get('revision'));
    if (!Number.isSafeInteger(revision) || revision < 0 || !form.has('revision')) {
      return { ok: false, message: 'Vuelve a abrir el editor para guardar tus cambios.' };
    }
    const store = contentStore();
    const content = extractContent(form, (await store.read()).content);
    const cover = await extractCover(form);
    const published = await store.publish(revision, content, cover);
    if (!published) {
      return {
        ok: false,
        conflict: true,
        message: 'Hay cambios publicados desde otra pestaña. Vuelve a cargar el editor para verlos antes de guardar.',
      };
    }
    revalidatePath('/');
    revalidatePath('/servicios');
    return { ok: true, published };
  } catch (error) {
    if (error instanceof ContentError) return { ok: false, message: error.message, field: error.field };
    console.error('Error al guardar el contenido de la barbería', error);
    return { ok: false, message: 'No se guardaron los cambios. Inténtalo de nuevo.' };
  }
}
