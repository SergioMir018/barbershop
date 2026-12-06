'use client';

import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import type { ContactOverrides } from '../../lib/contact-env.ts';
import { MAX_ADDRESS_LENGTH, MAX_COVER_BYTES, MAX_SERVICES, type SiteContent } from '../../lib/content.ts';
import type { PublishedContent } from '../../lib/content-store.ts';
import { saveContent, type SaveResult } from './actions.ts';

type ServiceItem = SiteContent['services'][number] & { id: number };
type TextKey = Exclude<keyof SiteContent, 'services'>;

export function ContentEditor({ initial, contactOverrides }: { initial: PublishedContent; contactOverrides: ContactOverrides }) {
  const [content, setContent] = useState(initial.content);
  const [services, setServices] = useState(initial.content.services.map((service, id) => ({ ...service, id })));
  const [revision, setRevision] = useState(initial.revision);
  const [coverVersion, setCoverVersion] = useState(initial.coverVersion);
  const [coverFileName, setCoverFileName] = useState('');
  const [restoreCover, setRestoreCover] = useState(false);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<SaveResult | null>(null);
  const nextId = useRef(services.length);
  const upload = useRef<HTMLInputElement>(null);
  const error = result?.ok === false ? result : null;

  function update(key: TextKey, value: string) {
    setContent((previous) => ({ ...previous, [key]: value }));
    if (!error?.conflict) setResult(null);
  }

  function changeService(index: number, patch: Partial<ServiceItem>) {
    setServices((previous) => previous.map((service, i) => i === index ? { ...service, ...patch } : service));
    if (!error?.conflict) setResult(null);
  }

  function moveService(index: number, step: number) {
    const target = index + step;
    const movedId = services[index].id;
    setServices((previous) => {
      const list = [...previous];
      const [moving] = list.splice(index, 1);
      list.splice(target, 0, moving);
      return list;
    });
    if (target === 0 || target === services.length - 1) {
      requestAnimationFrame(() => document.getElementById(`service-${movedId}-name`)?.focus());
    }
    if (!error?.conflict) setResult(null);
  }

  function addService() {
    const id = nextId.current++;
    setServices((previous) => [...previous, { id, name: '', description: '' }]);
    if (!error?.conflict) setResult(null);
    requestAnimationFrame(() => document.getElementById(`service-${id}-name`)?.focus());
  }

  function removeService(index: number) {
    setServices((previous) => previous.filter((_, i) => i !== index));
    if (!error?.conflict) setResult(null);
    const next = services[index + 1] ?? services[index - 1];
    if (next) requestAnimationFrame(() => document.getElementById(`service-${next.id}-name`)?.focus());
  }

  function field(key: string) {
    return error?.field === key ? { 'aria-invalid': true, 'aria-describedby': 'save-error' } : {};
  }

  function input(key: TextKey, label: string, max: number, options?: { required?: boolean; type?: 'text' | 'url' | 'tel'; rows?: number }) {
    const override = key === 'address' || key === 'whatsapp' ? contactOverrides[key] : undefined;
    const envKey = key === 'address' ? 'BARBERIA_ADDRESS' : 'BARBERIA_WHATSAPP';
    const props = {
      ...field(key), id: key, name: key, value: override ?? content[key], maxLength: max, required: options?.required, readOnly: !!override,
      ...(override ? { 'aria-describedby': `${key}-environment` } : {}),
    };
    return (
      <div className="editor-field">
        <label htmlFor={key}>{label}</label>
        {options?.rows ? (
          <textarea {...props} rows={options.rows} onChange={(event) => update(key, event.target.value)} />
        ) : (
          <input {...props} type={options?.type || 'text'} onChange={(event) => update(key, event.target.value)} />
        )}
        {override ? <small id={`${key}-environment`}>Configurado en <code>{envKey}</code>.</small> : null}
      </div>
    );
  }

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const file = upload.current?.files?.[0];
    if (file && file.size > MAX_COVER_BYTES) {
      setResult({ ok: false, field: 'cover', message: 'Elige una foto de hasta 4 MB.' });
      return;
    }
    setPending(true);
    setResult(null);
    try {
      const outcome = await saveContent(form);
      setResult(outcome);
      if (outcome.ok) {
        setRevision(outcome.published.revision);
        setCoverVersion(outcome.published.coverVersion);
        setContent(outcome.published.content);
        setServices((previous) => outcome.published.content.services.map((item, index) => ({ ...item, id: previous[index].id })));
        setRestoreCover(false);
        setCoverFileName('');
        if (upload.current) upload.current.value = '';
      }
    } catch {
      setResult({ ok: false, message: 'No se guardaron los cambios. Comprueba la conexión e inténtalo de nuevo.' });
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="editor-form" method="post" onSubmit={publish} aria-label="Editar sitio público">
      <input name="revision" type="hidden" value={revision} />
      <fieldset className="editor-sections" disabled={pending}>
        <section className="editor-section" id="presentacion" aria-labelledby="presentacion-titulo">
          <h2 id="presentacion-titulo">Presentación</h2>
          {input('name', 'Nombre de la barbería', 64, { required: true })}
          {input('headline', 'Título de la portada', 96, { required: true })}
          {input('intro', 'Texto de presentación', 360, { required: true, rows: 3 })}
          <div className="editor-cover">
            <img src={coverVersion ? `/media/portada/${coverVersion}` : '/portada.webp'} alt="Foto de portada publicada" width={144} height={96} />
            <div className="editor-field">
              <label htmlFor="cover">Foto de portada</label>
              <div className="file-control">
                <span className="file-control-button" aria-hidden="true">Elegir archivo</span>
                <span className="file-control-name" aria-hidden="true">{coverFileName || 'Ningún archivo seleccionado'}</span>
                <input {...field('cover')} aria-describedby={error?.field === 'cover' ? 'cover-help save-error' : 'cover-help'} ref={upload} id="cover" name="cover" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => {
                  setCoverFileName(event.currentTarget.files?.[0]?.name ?? '');
                  setRestoreCover(false);
                  if (!error?.conflict) setResult(null);
                }} />
              </div>
              <small id="cover-help">JPEG, PNG o WebP. Hasta 4 MB.</small>
              {coverVersion ? (
                <label className="checkbox-label">
                  <input name="restoreCover" type="checkbox" checked={restoreCover} onChange={(event) => {
                    setRestoreCover(event.target.checked);
                    if (event.target.checked && upload.current) {
                      upload.current.value = '';
                      setCoverFileName('');
                    }
                    if (!error?.conflict) setResult(null);
                  }} /> Usar la foto de ejemplo
                </label>
              ) : null}
            </div>
          </div>
        </section>

        <section className="editor-section" id="servicios" aria-labelledby="servicios-titulo">
          <h2 id="servicios-titulo">Servicios</h2>
          <ol className="service-editor-list">
            {services.map((service, index) => (
              <li key={service.id} className="service-editor">
                <fieldset>
                  <legend>{service.name.trim() || `Servicio ${index + 1}`}</legend>
                  <div className="service-editor-actions">
                    <button type="button" className="icon-button" onClick={() => moveService(index, -1)} disabled={index === 0} aria-label={`Subir servicio ${index + 1}`}><ArrowUp size={17} aria-hidden="true" /></button>
                    <button type="button" className="icon-button" onClick={() => moveService(index, 1)} disabled={index === services.length - 1} aria-label={`Bajar servicio ${index + 1}`}><ArrowDown size={17} aria-hidden="true" /></button>
                    <button type="button" className="icon-button" onClick={() => removeService(index)} disabled={services.length <= 1} aria-label={`Quitar servicio ${index + 1}`}><Trash2 size={17} aria-hidden="true" /></button>
                  </div>
                  <div className="editor-field">
                    <label htmlFor={`service-${service.id}-name`}>Nombre del servicio</label>
                    <input {...field(`service-${index}-name`)} id={`service-${service.id}-name`} name="serviceName" value={service.name} maxLength={72} required onChange={(event) => changeService(index, { name: event.target.value })} />
                  </div>
                  <div className="editor-field">
                    <label htmlFor={`service-${service.id}-description`}>Descripción</label>
                    <textarea {...field(`service-${index}-description`)} id={`service-${service.id}-description`} name="serviceDescription" value={service.description} maxLength={240} rows={2} required onChange={(event) => changeService(index, { description: event.target.value })} />
                  </div>
                </fieldset>
              </li>
            ))}
          </ol>
          <button className="button button--outline" type="button" onClick={addService} disabled={services.length >= MAX_SERVICES}><Plus size={17} aria-hidden="true" /> Agregar servicio</button>
        </section>

        <section className="editor-section" id="ubicacion" aria-labelledby="ubicacion-titulo">
          <h2 id="ubicacion-titulo">Ubicación</h2>
          {input('address', contactOverrides.coordinates ? 'Dirección visible (opcional)' : 'Dirección para Google Maps', MAX_ADDRESS_LENGTH, { rows: 2 })}
          {contactOverrides.coordinates ? <p>Google Maps usa el punto de <code>BARBERIA_COORDINATES</code>.</p> : null}
          {input('hours', 'Horario de atención', 180, { rows: 2 })}
        </section>

        <section className="editor-section" id="redes" aria-labelledby="redes-titulo">
          <h2 id="redes-titulo">Redes sociales</h2>
          {input('instagram', 'Enlace a Instagram', 300, { type: 'url' })}
          {input('facebook', 'Enlace a Facebook', 300, { type: 'url' })}
          {input('whatsapp', 'WhatsApp con código de país', 30, { type: 'tel' })}
          {input('whatsappMessage', 'Mensaje predeterminado de WhatsApp', 300, { rows: 3 })}
        </section>
      </fieldset>

      <div className="editor-save">
        <div className="editor-save-inner">
          <div>
            <p className="form-error" id="save-error" role="alert">{error?.message}</p>
            <p className="save-success" role="status">{result?.ok ? 'Cambios publicados.' : ''}</p>
            {error?.conflict ? <button className="text-button" type="button" onClick={() => window.location.reload()}>Descartar borrador y recargar</button> : null}
          </div>
          <button className="button button--ink" type="submit" disabled={pending || error?.conflict}>{pending ? 'Guardando…' : 'Guardar y publicar'}</button>
        </div>
      </div>
    </form>
  );
}
