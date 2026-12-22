import type { Activity, Id, TripState } from '../types';
import { remainingBudgets, targetIds } from './budget';
import { DAY, clockToMin, toMin } from './time';

export interface Interval {
  start: number;
  end: number;
}

/** Élément du tronc central : arrivée, départ, pilier, ou activité engageant tout le groupe. */
export interface Anchor extends Interval {
  id: Id;
  kind: 'arrival' | 'departure' | 'pillar' | 'activity';
}

export interface Suggestion {
  activity: Activity;
  /** Premier début possible dans le créneau. */
  start: number;
}

export interface Segment extends Interval {
  suggestions: Suggestion[];
  /** Activités validées/faites d'un sous-groupe : en branche, sans couper le tronc. */
  branches: Activity[];
}

export interface Step {
  anchor: Anchor;
  /** Temps libre après cet ancrage, découpé jour par jour. */
  segments: Segment[];
}

export interface Plan {
  steps: Step[];
  unplaced: { activity: Activity; reason: string }[];
  warnings: string[];
}

const scheduled = (a: Activity): Interval => {
  const start = toMin(a.scheduledStart!);
  return { start, end: start + a.durationMin };
};

/** Plages quotidiennes autorisées qui recoupent l'intervalle. */
function allowed(a: Activity, s: TripState, within: Interval): Interval[] {
  const from = clockToMin(a.window?.from ?? s.config.dayStart);
  let to = clockToMin(a.window?.to ?? s.config.dayEnd);
  if (to <= from) to += DAY;
  const out: Interval[] = [];
  for (let day = Math.floor(within.start / DAY) * DAY - DAY; day < within.end; day += DAY) {
    const start = Math.max(day + from, within.start);
    const end = Math.min(day + to, within.end);
    if (end > start) out.push({ start, end });
  }
  return out;
}

/** Premier début possible, en évitant les périodes `busy`. */
export function firstSlot(a: Activity, s: TripState, within: Interval, busy: Interval[]): number | null {
  for (const w of allowed(a, s, within)) {
    let t = w.start;
    for (const b of [...busy].sort((x, y) => x.start - y.start)) {
      if (b.end <= t) continue;
      if (b.start >= t + a.durationMin) break;
      t = b.end;
    }
    if (t + a.durationMin <= w.end) return t;
  }
  return null;
}

/** Découpe un temps libre à chaque début de journée. */
function splitByDay(free: Interval, dayStart: number): Interval[] {
  const out: Interval[] = [];
  let t = free.start;
  while (t < free.end) {
    const next = Math.floor((t - dayStart) / DAY) * DAY + DAY + dayStart;
    out.push({ start: t, end: Math.min(next, free.end) });
    t = next;
  }
  return out;
}

export function buildPlan(s: TripState): Plan {
  const arrival = toMin(s.config.arrival);
  const departure = toMin(s.config.departure);
  const warnings: string[] = [];
  if (!(departure > arrival)) {
    return { steps: [], unplaced: [], warnings: ["Le départ doit être postérieur à l'arrivée."] };
  }

  const planned = s.activities.filter((a) => a.status !== 'idea' && a.scheduledStart);
  const wholeGroup = (a: Activity) =>
    s.participants.length === 0 || targetIds(a, s).length === s.participants.length;
  const side = planned.filter((a) => !wholeGroup(a));

  const trunk: Anchor[] = [
    ...s.pillars.map((p) => ({
      id: p.id, kind: 'pillar' as const, start: toMin(p.start), end: toMin(p.start) + p.durationMin,
    })),
    ...planned.filter(wholeGroup).map((a) => ({ id: a.id, kind: 'activity' as const, ...scheduled(a) })),
  ].sort((a, b) => a.start - b.start);

  const anchors: Anchor[] = [
    { id: 'arrival', kind: 'arrival', start: arrival, end: arrival },
    ...trunk,
    { id: 'departure', kind: 'departure', start: departure, end: departure },
  ];

  const nameOf = (id: Id) =>
    s.pillars.find((p) => p.id === id)?.title ?? s.activities.find((a) => a.id === id)?.name ?? id;

  let cursor = arrival;
  trunk.forEach((a) => {
    if (a.start < arrival || a.end > departure) warnings.push(`« ${nameOf(a.id)} » déborde des dates du séjour.`);
    else if (a.start < cursor) warnings.push(`« ${nameOf(a.id)} » chevauche l'événement précédent.`);
    cursor = Math.max(cursor, a.end);
  });

  const rest = remainingBudgets(s);
  const ideas = s.activities.filter((a) => a.status === 'idea');
  const affordable = (a: Activity) =>
    targetIds(a, s).some((id) => a.votes[id]?.wants || a.pricePerPerson <= rest[id]);
  const placed = new Set<Id>();

  cursor = arrival;
  const steps: Step[] = anchors.map((anchor, i) => {
    cursor = Math.max(cursor, anchor.end);
    const next = anchors[i + 1];
    const segments: Segment[] = [];
    if (next) {
      const free = { start: cursor, end: Math.min(next.start, departure) };
      for (const part of splitByDay(free, clockToMin(s.config.dayStart))) {
        const suggestions: Suggestion[] = [];
        for (const activity of ideas) {
          const ids = targetIds(activity, s);
          // Un sous-groupe déjà pris n'est pas libre pour une autre activité.
          const busy = side.filter((b) => targetIds(b, s).some((id) => ids.includes(id))).map(scheduled);
          const start = firstSlot(activity, s, part, busy);
          if (start === null || !affordable(activity)) continue;
          suggestions.push({ activity, start });
          placed.add(activity.id);
        }
        const branches = side.filter((b) => {
          const t = scheduled(b).start;
          return t >= part.start && t < part.end;
        });
        const awake = allowed({ window: null } as Activity, s, part).length > 0;
        if (awake || suggestions.length || branches.length) segments.push({ ...part, suggestions, branches });
      }
    }
    return { anchor, segments };
  });

  const unplaced = ideas
    .filter((a) => !placed.has(a.id))
    .map((activity) => ({
      activity,
      reason: targetIds(activity, s).length === 0 ? 'aucun participant ciblé'
        : !affordable(activity) ? 'hors budget pour tous les ciblés'
        : 'aucun créneau assez long',
    }));

  return { steps, unplaced, warnings };
}
