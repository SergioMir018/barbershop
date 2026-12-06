import { ArrowDown, Camera, Clock3, MapPin, MessageCircle, UsersRound } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { locationLinks, socialLinks, whatsAppLink } from '../lib/content.ts';
import { coverUrl, readPublicContent } from '../lib/content-store.ts';
import { HomeMotion } from './home-motion.tsx';
import { OpeningHours } from './opening-hours.tsx';
import { PublicShell } from './public-shell.tsx';

const socialIcons = { Instagram: Camera, Facebook: UsersRound, WhatsApp: MessageCircle };
const stylePhotos = new Map([
  ['Corte clásico', '/corte-clasico.webp'],
  ['Degradado', '/degradado.webp'],
  ['Arreglo de barba', '/arreglo-barba.webp'],
]);

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const { content } = await readPublicContent();
  return { title: content.name, description: content.intro };
}

export default async function HomePage() {
  await connection();
  const { content, coverVersion, coordinates } = await readPublicContent();
  const maps = locationLinks(content.address, coordinates);
  const networks = socialLinks(content);
  const whatsapp = whatsAppLink(content);

  return (
    <PublicShell page="home" name={content.name} whatsapp={whatsapp}>
      <HomeMotion>
        <section className="site-shell landing-hero" aria-labelledby="portada-titulo" data-home-hero>
          <div className="landing-copy">
            <h1 id="portada-titulo" data-hero-copy>{content.headline}</h1>
            <p data-hero-copy>{content.intro}</p>
            <div className="landing-actions" data-hero-copy>
              <Link className="public-button public-button--accent" href="/servicios">Ver servicios</Link>
              <a className="public-button public-button--outline" href={maps.directions ?? '#ubicacion'}>Cómo llegar</a>
            </div>
            <a className="landing-scroll-cue" href="#estilos" data-hero-copy><ArrowDown size={18} aria-hidden="true" /> Explorar la barbería</a>
          </div>
          <div className="landing-art" data-hero-frame>
            <div className="landing-photo">
              <img src={coverUrl(coverVersion)} alt="" width={1200} height={1200} fetchPriority="high" data-scroll-photo />
            </div>
            <span className="landing-spark" aria-hidden="true" data-hero-spark />
          </div>
        </section>

        <section className="home-styles" id="estilos" aria-labelledby="estilos-titulo">
          <svg className="home-style-divider" viewBox="0 0 1200 80" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path d="M0 58C196 75 305 78 488 45S766 13 915 38 1107 64 1200 42V80H0Z" />
            <path d="M0 58C196 75 305 78 488 45S766 13 915 38 1107 64 1200 42" vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="site-shell home-style-grid">
            <div className="home-style-intro" data-scroll-reveal>
              <h2 id="estilos-titulo">Encuentra tu estilo</h2>
              <div>
                <p>Explora los cortes y elige qué quieres cambiar en tu próxima visita.</p>
                <Link className="public-button public-button--outline" href="/servicios">Ver todos los servicios</Link>
              </div>
            </div>
            <ul className="home-style-cards">
              {content.services.slice(0, 3).map((service, index) => (
                <li key={`${service.name}-${index}`}>
                  <Link className="home-style-card" href={`/servicios#servicio-${index + 1}`} aria-labelledby={`estilo-${index + 1}`} data-scroll-reveal={index * 0.09} data-scroll-tilt={2.5 * (index - 1)}>
                    <div className="home-style-photo">
                      <img src={stylePhotos.get(service.name) ?? '/servicios.webp'} alt="" width={512} height={530} loading="lazy" />
                    </div>
                    <div className="home-style-card-copy">
                      <h3 id={`estilo-${index + 1}`}>{service.name}</h3>
                      <p>{service.description}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <OpeningHours hours={content.hours} />

        <section className="home-visit" id="ubicacion" aria-labelledby="ubicacion-titulo">
          <div className={`site-shell home-visit-grid${maps.embed ? ' home-visit-grid--map' : ''}`}>
            <div className="home-visit-copy" data-scroll-reveal>
              <h2 id="ubicacion-titulo">Visítanos</h2>
              {content.address ? <address>{content.address}</address> : <p>{maps.pin ? 'Consulta el punto exacto de la barbería en Google Maps.' : 'Dirección por confirmar.'}</p>}
              {content.hours ? <a className="home-hours-link" href="#horario"><Clock3 size={18} aria-hidden="true" /> Ver horario</a> : null}
              {maps.directions ? (
                <div className="home-visit-actions">
                  <a className="public-button public-button--accent" href={maps.directions}><MapPin size={20} aria-hidden="true" /> Cómo llegar</a>
                  {maps.pin ? <a className="home-map-link" href={maps.pin}>Ver punto en el mapa</a> : null}
                </div>
              ) : null}
            </div>
            {maps.embed ? (
              <div className="home-map-frame" data-scroll-reveal="0.12">
                <iframe title={`Mapa de ${content.name} en Google Maps`} src={maps.embed} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
              </div>
            ) : null}
          </div>
        </section>

        <section className="home-social" id="redes" aria-labelledby="redes-titulo">
          <div className="site-shell home-social-inner" data-scroll-reveal>
            <h2 id="redes-titulo">Redes sociales</h2>
            {networks.length ? (
              <ul className="social-list">
                {networks.map(({ href, name }) => {
                  const Icon = socialIcons[name];
                  return <li key={name}><a href={href}><Icon size={19} aria-hidden="true" /> {name}</a></li>;
                })}
              </ul>
            ) : <p>Los perfiles y el número de WhatsApp estarán disponibles aquí.</p>}
          </div>
        </section>
      </HomeMotion>
    </PublicShell>
  );
}
