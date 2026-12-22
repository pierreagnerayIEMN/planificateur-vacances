import type { Activity, Entity, TripState, Vote } from '../types';

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

export function emptyTrip(): TripState {
  return {
    schemaVersion: 1,
    tripId: newId(),
    config: {
      destination: '', arrival: '2027-07-10T14:00', departure: '2027-07-13T17:00',
      dayStart: '08:00', dayEnd: '23:00', updatedAt: 0,
    },
    participants: [], pillars: [], activities: [], deleted: {},
  };
}

type Check = (v: any) => boolean;
const str: Check = (v) => typeof v === 'string';
const num: Check = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const clock: Check = (v) => str(v) && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const date: Check = (v) => str(v) && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v) && !Number.isNaN(Date.parse(`${v}:00Z`));
const obj: Check = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const shape = (spec: Record<string, Check>): Check => (v) => obj(v) && Object.entries(spec).every(([k, c]) => c(v[k]));
const list = (c: Check): Check => (v) => Array.isArray(v) && v.every(c);
const record = (c: Check): Check => (v) => obj(v) && Object.values(v).every(c);
const duration: Check = (v) => num(v) && v > 0 && v <= 14 * 1440;

const entity = { id: str, updatedAt: num };
const trip = shape({
  schemaVersion: (v) => v === 1,
  tripId: str,
  config: shape({ destination: str, arrival: date, departure: date, dayStart: clock, dayEnd: clock, updatedAt: num }),
  participants: list(shape({
    ...entity, name: str, color: (v) => /^#[0-9a-f]{6}$/i.test(v), maxBudget: num,
    departurePlace: str, departureAt: (v) => v === '' || date(v),
  })),
  pillars: list(shape({ ...entity, title: str, place: str, start: date, durationMin: duration, pricePerPerson: num })),
  activities: list(shape({
    ...entity, name: str, place: str, durationMin: duration, pricePerPerson: num,
    window: (v) => v === null || shape({ from: clock, to: clock })(v),
    targets: (v) => v === 'all' || list(str)(v),
    addedBy: (v) => v === null || str(v),
    status: (v) => ['idea', 'validated', 'done'].includes(v),
    scheduledStart: (v) => v === null || date(v),
    votes: record(shape({ wants: (v) => typeof v === 'boolean', updatedAt: num })),
  })),
  deleted: record(num),
});

/** Lit un fichier partagé ; refuse tout ce qui n'a pas la forme attendue. */
export function parseTrip(text: string): TripState {
  const data: unknown = JSON.parse(text);
  if (!trip(data)) throw new Error("Ce fichier n'est pas un voyage valide.");
  return data as TripState;
}

const newest = <T extends { updatedAt: number }>(a: T, b: T) => (b.updatedAt > a.updatedAt ? b : a);

function mergeList<T extends Entity>(
  a: T[], b: T[], deleted: Record<string, number>, combine: (x: T, y: T) => T = newest,
): T[] {
  const byId = new Map(a.map((x) => [x.id, x]));
  for (const y of b) {
    const x = byId.get(y.id);
    byId.set(y.id, x ? combine(x, y) : y);
  }
  return [...byId.values()].filter((x) => !(x.id in deleted));
}

function mergeActivity(a: Activity, b: Activity): Activity {
  const votes: Record<string, Vote> = { ...a.votes };
  for (const [id, v] of Object.entries(b.votes)) votes[id] = votes[id] ? newest(votes[id], v) : v;
  return { ...newest(a, b), votes };
}

/** Réunit deux versions du même voyage : la modification la plus récente gagne, élément par élément. */
export function mergeTrips(mine: TripState, theirs: TripState): TripState {
  const deleted = { ...mine.deleted, ...theirs.deleted };
  return {
    ...mine,
    config: newest(mine.config, theirs.config),
    participants: mergeList(mine.participants, theirs.participants, deleted),
    pillars: mergeList(mine.pillars, theirs.pillars, deleted),
    activities: mergeList(mine.activities, theirs.activities, deleted, mergeActivity),
    deleted,
  };
}
