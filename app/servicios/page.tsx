import { MessageCircle, Scissors } from 'lucide-react';
import type { Metadata } from 'next';
import { connection } from 'next/server';
import { whatsAppLink } from '../../lib/content.ts';
import { readPublicContent } from '../../lib/content-store.ts';
import { PublicShell } from '../public-shell.tsx';

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const { content } = await readPublicContent();
  return {
    title: `Servicios de barbería | ${content.name}`,
    description: 'Consulta el catálogo de cortes y servicios de la barbería.',
  };
}

export default async function ServicesPage() {
  await connection();
  const { content } = await readPublicContent();
  const whatsapp = whatsAppLink(content);

  return (
    <PublicShell page="services" name={content.name} whatsapp={whatsapp}>
      <section className="catalog-heading" aria-labelledby="servicios-titulo">
        <div className="site-shell catalog-heading-inner">
          <h1 id="servicios-titulo">Servicios de barbería</h1>
          <span className="catalog-stamp"><Scissors aria-hidden="true" size={52} strokeWidth={1.45} /></span>
        </div>
      </section>

      <div className="site-shell catalog-layout">
        <div className="catalog-photo">
          <img src="/servicios.webp" alt="" width={1536} height={1024} />
        </div>
        <div className="catalog-details">
          <ul className="catalog-list" aria-labelledby="servicios-titulo">
            {content.services.map((service, index) => (
              <li id={`servicio-${index + 1}`} key={`${service.name}-${index}`}>
                <h2>{service.name}</h2>
                <p>{service.description}</p>
              </li>
            ))}
          </ul>
          <a className="public-button public-button--accent" href={whatsapp ?? '/#redes'}>
            <MessageCircle size={21} aria-hidden="true" /> {whatsapp ? 'Consultar por WhatsApp' : 'Ver opciones de contacto'}
          </a>
        </div>
      </div>
    </PublicShell>
  );
}
