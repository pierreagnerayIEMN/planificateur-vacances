import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Activity, ActivityStatus, Id, LocalDateTime, Participant, Pillar, TripConfig, TripState } from './types';
import { emptyTrip } from './lib/io';

type Collection = 'participants' | 'pillars' | 'activities';
type Item = { participants: Participant; pillars: Pillar; activities: Activity };

interface Store {
  trip: TripState;
  replace: (trip: TripState) => void;
  setConfig: (patch: Partial<TripConfig>) => void;
  /** Crée ou met à jour (même id). */
  save: <K extends Collection>(key: K, item: Item[K]) => void;
  remove: (key: Collection, id: Id) => void;
  toggleVote: (activityId: Id, participantId: Id) => void;
  setStatus: (activityId: Id, status: ActivityStatus, start?: LocalDateTime) => void;
}

export const useStore = create<Store>()(
  persist(
    (set) => {
      const edit = (fn: (t: TripState) => Partial<TripState>) =>
        set((s) => ({ trip: { ...s.trip, ...fn(s.trip) } }));
      const patchActivity = (id: Id, fn: (a: Activity) => Activity) =>
        edit((t) => ({ activities: t.activities.map((a) => (a.id === id ? fn(a) : a)) }));

      return {
        trip: emptyTrip(),
        replace: (trip) => set({ trip }),
        setConfig: (patch) => edit((t) => ({ config: { ...t.config, ...patch, updatedAt: Date.now() } })),
        save: (key, item) =>
          edit((t) => {
            const items = t[key] as Item[typeof key][];
            const next = { ...item, updatedAt: Date.now() };
            return {
              [key]: items.some((x) => x.id === item.id)
                ? items.map((x) => (x.id === item.id ? next : x))
                : [...items, next],
            };
          }),
        remove: (key, id) =>
          edit((t) => ({
            [key]: t[key].filter((x) => x.id !== id),
            deleted: { ...t.deleted, [id]: Date.now() },
          })),
        toggleVote: (activityId, pid) =>
          patchActivity(activityId, (a) => ({
            ...a,
            votes: { ...a.votes, [pid]: { wants: !a.votes[pid]?.wants, updatedAt: Date.now() } },
          })),
        setStatus: (id, status, start) =>
          patchActivity(id, (a) => ({
            ...a,
            status,
            scheduledStart: status === 'idea' ? null : (start ?? a.scheduledStart),
            updatedAt: Date.now(),
          })),
      };
    },
    { name: 'planificateur-vacances' },
  ),
);
