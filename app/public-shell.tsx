import { MessageCircle } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Brand } from './brand.tsx';

type PublicPage = 'home' | 'services';

export function PublicShell({ page, name, whatsapp, children }: { page: PublicPage; name: string; whatsapp: string | null; children: ReactNode }) {
  const location = page === 'home' ? '#ubicacion' : '/#ubicacion';
  const contact = page === 'home' ? '#redes' : '/#redes';

  return (
    <div className="public-site" id="inicio">
      <a className="skip-link" href="#contenido">Saltar al contenido</a>
      <header className="public-header">
        <div className="site-shell public-header-inner">
          <Brand name={name} />
          <nav className="public-nav" aria-label="Navegación principal">
            <Link href="/" aria-current={page === 'home' ? 'page' : undefined}>Inicio</Link>
            <Link href="/servicios" aria-current={page === 'services' ? 'page' : undefined}>Servicios</Link>
            <Link href={location}>Ubicación</Link>
          </nav>
          <a className="public-button public-button--outline header-contact" href={whatsapp ?? contact}>
            <MessageCircle size={20} aria-hidden="true" /> {whatsapp ? 'WhatsApp' : 'Contacto'}
          </a>
        </div>
      </header>

      <main id="contenido" tabIndex={-1}>{children}</main>

      <footer className="public-footer">
        <div className="site-shell public-footer-inner">
          <Brand name={name} />
          <nav aria-label="Pie de página">
            {page === 'home' ? (
              <Link href="/servicios">Servicios</Link>
            ) : (
              <Link href={contact}>Redes sociales</Link>
            )}
          </nav>
        </div>
      </footer>
    </div>
  );
}
