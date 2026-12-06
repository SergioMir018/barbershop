'use client';

import { createAuthClient } from 'better-auth/react';
import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

const client = createAuthClient();

export function SignInForm({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      const result = await client.signIn.email({
        email: String(form.get('email') || '').trim(),
        password: String(form.get('password') || ''),
      });
      if (result.error) {
        const message = result.error.status === 429
          ? 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.'
          : 'Revisa tu correo y tu contraseña.';
        setError(message);
        return;
      }
      router.refresh();
    } catch {
      setError('No se pudo iniciar sesión. Inténtalo de nuevo.');
    } finally {
      setPending(false);
    }
  }

  if (!configured) {
    return <p className="setup-note">Configura la cuenta con <code>npm run admin:setup</code>. Los pasos están en el README del proyecto.</p>;
  }

  return (
    <form className="login-form" method="post" onSubmit={signIn}>
      <noscript>Activa JavaScript para iniciar sesión.</noscript>
      <label htmlFor="email">Correo electrónico</label>
      <input id="email" name="email" type="email" autoComplete="username" required />
      <label htmlFor="password">Contraseña</label>
      <input id="password" name="password" type="password" autoComplete="current-password" required />
      <p className="form-error" role="alert">{error}</p>
      <button className="button button--ink" type="submit" disabled={pending}>{pending ? 'Entrando…' : 'Iniciar sesión'}</button>
    </form>
  );
}

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');

  async function signOut() {
    setPending(true);
    setMessage('');
    try {
      const result = await client.signOut();
      if (result.error) throw result.error;
      router.refresh();
    } catch {
      setMessage('No se pudo cerrar la sesión. Inténtalo de nuevo.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button className="button button--outline" type="button" onClick={signOut} disabled={pending}>
        <LogOut aria-hidden="true" size={16} /> {pending ? 'Saliendo…' : 'Cerrar sesión'}
      </button>
      <span className="form-error" role="alert">{message}</span>
    </div>
  );
}
