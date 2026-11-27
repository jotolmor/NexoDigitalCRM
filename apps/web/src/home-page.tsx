import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { normalizeDay, type DayData } from './agenda-grid';
import { daySummary, formatDuration } from './home-summary';
import { statusLabels, longDate } from './agenda-slot-panel';
import './home-page.css';

type Props = {
  scope: string[]; today: string; timezone: string;
  load: (path: string) => Promise<any>;
  onOpenAgenda: () => void; onNewAppointment: () => void;
};

function clinicMinute(timezone: string) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const value = (type: string) => Number(parts.find(part => part.type === type)?.value ?? 0);
  return value('hour') * 60 + value('minute');
}

/** Inicio: today at a glance, built from the same /dashboard/day data as the agenda. */
export function HomePage({ scope, today, timezone, load, onOpenAgenda, onNewAppointment }: Props) {
  const [now, setNow] = useState(() => clinicMinute(timezone));
  useEffect(() => {
    const tick = () => setNow(clinicMinute(timezone));
    const timer = window.setInterval(tick, 60_000);
    window.addEventListener('focus', tick);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', tick); };
  }, [timezone]);
  const day = useQuery({ queryKey: ['calendar-day', 'agenda', ...scope, today], queryFn: async (): Promise<DayData> => normalizeDay(await load('/dashboard/day?date=' + today), today) });
  const summary = day.data ? daySummary(day.data, now) : null;
  const title = longDate(today);

  return <>
    <header><div><p className="eyebrow">Resumen del día</p><h1>Inicio</h1><p className="home-date">{title.charAt(0).toUpperCase() + title.slice(1)}</p></div>
      <button type="button" className="primary page-action" onClick={onNewAppointment}>+ Nueva cita</button></header>
    {day.isPending && <p role="status">Cargando el resumen…</p>}
    {day.error && <p className="error" role="alert">{day.error instanceof Error ? day.error.message : 'No se pudo cargar el resumen del día.'}</p>}
    {summary && <>
      <section className="home-stats" aria-label="Cifras de hoy">
        <article className="panel home-stat"><h2>Citas hoy</h2><strong>{summary.total}</strong></article>
        <article className="panel home-stat"><h2>Siguiente cita</h2>{summary.next
          ? <><strong>{summary.next.start}</strong><span>{summary.next.patient}</span><span>{summary.next.professional}</span></>
          : <span className="home-stat-empty">No quedan citas hoy</span>}</article>
        <article className="panel home-stat"><h2>Huecos libres</h2><strong>{formatDuration(summary.freeMinutes)}</strong>
          <span>{summary.freeProfessionals === 1 ? '1 profesional' : `${summary.freeProfessionals} profesionales`}</span></article>
        <article className="panel home-stat"><h2>Ausencias</h2><strong>{summary.absences.length}</strong>
          {summary.absences.length ? summary.absences.map(item => <span key={item.name}>{item.name}{item.reason ? ` · ${item.reason}` : ''}</span>) : <span>Nadie falta hoy</span>}</article>
      </section>
      <section className="panel home-timeline" aria-label="Citas de hoy">
        <h2>Hoy</h2>
        {summary.timeline.length === 0 ? <p className="empty">No hay citas hoy.</p> : <ul>
          {summary.timeline.map(item => <li key={item.id} className={item.past ? 'is-past' : undefined}>
            <span className="home-time">{item.start}–{item.end}</span>
            <span className="home-who"><b>{item.patient}</b><span>{item.professional}{item.service ? ` · ${item.service}` : ''}</span></span>
            <span className={`home-status status-${item.status.toLowerCase()}`}>{statusLabels[item.status] ?? item.status}</span>
          </li>)}
        </ul>}
        <button type="button" className="link home-agenda-link" onClick={onOpenAgenda}>Ver agenda completa →</button>
      </section>
    </>}
  </>;
}
