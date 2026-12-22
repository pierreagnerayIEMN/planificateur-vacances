import type { ClockTime, LocalDateTime } from '../types';

export const DAY = 1440;

/** Minutes depuis 1970, en "UTC fictif" : aucun effet de fuseau ni d'heure d'été. */
export const toMin = (d: LocalDateTime): number => Date.parse(`${d}:00Z`) / 60000;
export const fromMin = (m: number): LocalDateTime => new Date(m * 60000).toISOString().slice(0, 16);

export const clockToMin = (c: ClockTime): number => {
  const [h, m] = c.split(':').map(Number);
  return h * 60 + m;
};

const dayFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
export const fmtDay = (m: number) => dayFmt.format(m * 60000);
export const fmtTime = (m: number) => fromMin(m).slice(11);
export const fmtDateTime = (m: number) => `${fmtDay(m)} ${fmtTime(m)}`;

export const fmtDuration = (min: number) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h} h${m ? ` ${String(m).padStart(2, '0')}` : ''}` : `${m} min`;
};
