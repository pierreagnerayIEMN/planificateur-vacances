import type { Activity, TripState } from '../types';
import { emptyTrip } from './io';

export function demoTrip(): TripState {
  const s = emptyTrip();
  const t = Date.now();
  s.config = { ...s.config, destination: 'Lisbonne', updatedAt: t };
  s.participants = [
    { id: 'p1', name: 'Alice', color: '#2563eb', maxBudget: 250, departurePlace: 'Paris', departureAt: '2027-07-10T10:30', updatedAt: t },
    { id: 'p2', name: 'Bilal', color: '#16a34a', maxBudget: 150, departurePlace: 'Lyon', departureAt: '2027-07-10T10:00', updatedAt: t },
    { id: 'p3', name: 'Chloé', color: '#d97706', maxBudget: 200, departurePlace: 'Nantes', departureAt: '2027-07-10T09:45', updatedAt: t },
  ];
  s.pillars = [
    { id: 'r1', title: 'Restaurant fado', place: 'Alfama', start: '2027-07-10T20:00', durationMin: 150, pricePerPerson: 35, updatedAt: t },
    { id: 'r2', title: 'Spectacle', place: 'Centre', start: '2027-07-12T18:00', durationMin: 120, pricePerPerson: 25, updatedAt: t },
  ];
  const act = (a: Partial<Activity> & Pick<Activity, 'id' | 'name' | 'durationMin' | 'pricePerPerson'>): Activity => ({
    place: '', window: null, targets: 'all', addedBy: 'p1', status: 'idea',
    scheduledStart: null, votes: {}, updatedAt: t, ...a,
  });
  s.activities = [
    act({ id: 'a1', name: 'Tour de Belém', place: 'Belém', durationMin: 120, pricePerPerson: 10, window: { from: '10:00', to: '17:30' } }),
    act({ id: 'a2', name: 'Cours de surf', place: 'Carcavelos', durationMin: 240, pricePerPerson: 55, targets: ['p1', 'p3'], addedBy: 'p3', votes: { p3: { wants: true, updatedAt: t } } }),
    act({ id: 'a3', name: 'Marché du matin', place: 'Campo de Ourique', durationMin: 90, pricePerPerson: 15, window: { from: '08:00', to: '12:00' }, addedBy: 'p2' }),
    act({ id: 'a4', name: 'Soirée Bairro Alto', durationMin: 180, pricePerPerson: 30, window: { from: '22:00', to: '03:00' }, addedBy: 'p2' }),
  ];
  return s;
}
