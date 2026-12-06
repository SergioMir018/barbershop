import type { Metadata } from 'next';
import { getAdminSession } from '../../lib/admin-session.ts';
import { authConfigured } from '../../lib/auth.ts';
import { readContactOverrides } from '../../lib/contact-env.ts';
import { contentStore, coverUrl } from '../../lib/content-store.ts';
import { Brand } from '../brand.tsx';
import { SignInForm, SignOutButton } from './auth-controls.tsx';
import { ContentEditor } from './content-editor.tsx';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Administración de la barbería', robots: { index: false, follow: false } };

export default async function AdminPage() {
  const [session, published] = await Promise.all([getAdminSession(), Promise.resolve().then(() => contentStore().read())]);

  return (
    <div className="admin-site">
      <a className="skip-link" href="#contenido">Saltar al contenido</a>
      <header className="site-header">
        <div className="site-shell admin-header">
          <Brand name={published.content.name} />
          <div className="admin-header-actions">
            <a className="admin-site-link" href="/" target={session ? '_blank' : undefined} rel={session ? 'noopener' : undefined}>{session ? 'Ver sitio público' : 'Volver al sitio'}</a>
            {session ? <SignOutButton /> : null}
          </div>
        </div>
      </header>

      {session ? (
        <main className="site-shell editor-page" id="contenido" tabIndex={-1}>
          <h1>Contenido del sitio</h1>
          <div className="editor-layout">
            <nav className="editor-nav" aria-label="Secciones del editor">
              <a href="#presentacion">Presentación</a>
              <a href="#servicios">Servicios</a>
              <a href="#ubicacion">Ubicación</a>
              <a href="#redes">Redes sociales</a>
            </nav>
            <ContentEditor initial={published} contactOverrides={readContactOverrides()} />
          </div>
        </main>
      ) : (
        <main className="site-shell login-page" id="contenido" tabIndex={-1}>
          <div className="login-photo"><img src={coverUrl(published.coverVersion)} alt="" width={1536} height={1024} /></div>
          <section className="login-panel" aria-labelledby="acceso-titulo">
            <h1 id="acceso-titulo">Administración</h1>
            <p>Accede al panel para editar el contenido de la barbería.</p>
            <SignInForm configured={authConfigured()} />
          </section>
        </main>
      )}
    </div>
  );
}
