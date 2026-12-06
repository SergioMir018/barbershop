import { ScissorTrail } from './scissor-trail.tsx';

export function OpeningHours({ hours }: { hours: string }) {
  const lines = hours.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (!lines.length) return null;

  return (
    <section className="home-hours" id="horario" aria-labelledby="horario-titulo">
      <ScissorTrail />
      <div className="site-shell home-hours-grid">
        <h2 id="horario-titulo" data-scroll-reveal>Horario de atención</h2>
        <div className="hours-card" data-scroll-reveal="0.08">
          <div className="hours-clock" aria-hidden="true">
            <div className="hours-clock-face">
              <span className="hours-clock-hand" data-hours-hand />
              <span className="hours-clock-center" />
            </div>
          </div>
          <div className="hours-list">
            {lines.map((line, index) => (
              <p key={`${index}-${line}`} className={/^\d/.test(line) ? 'hours-time' : undefined}>{line}</p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
