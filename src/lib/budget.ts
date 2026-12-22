import type { Activity, Id, TripState } from '../types';

export const targetIds = (a: Activity, s: TripState): Id[] => {
  const all = s.participants.map((p) => p.id);
  return a.targets === 'all' ? all : all.filter((id) => (a.targets as Id[]).includes(id));
};

/**
 * Qui paie : une idée coûte à ceux qui ont posé leur pastille ;
 * une activité validée ou faite coûte à tous les participants ciblés.
 */
export const payers = (a: Activity, s: TripState): Id[] => {
  const targets = targetIds(a, s);
  return a.status === 'idea' ? targets.filter((id) => a.votes[id]?.wants) : targets;
};

/** Budget restant par participant (négatif = dépassement). */
export function remainingBudgets(s: TripState): Record<Id, number> {
  const pillarsCost = s.pillars.reduce((sum, p) => sum + p.pricePerPerson, 0);
  const rest: Record<Id, number> = {};
  for (const p of s.participants) rest[p.id] = p.maxBudget - pillarsCost;
  for (const a of s.activities) for (const id of payers(a, s)) rest[id] -= a.pricePerPerson;
  return rest;
}
