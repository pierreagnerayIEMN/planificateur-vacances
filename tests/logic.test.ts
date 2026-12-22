import { describe, expect, it } from 'vitest';
import { demoTrip } from '../src/lib/demo';
import { remainingBudgets } from '../src/lib/budget';
import { buildPlan } from '../src/lib/schedule';
import { mergeTrips, parseTrip } from '../src/lib/io';
import { fmtTime } from '../src/lib/time';

const suggestions = (s = demoTrip()) => buildPlan(s).steps.flatMap((x) => x.segments.flatMap((g) => g.suggestions));

describe('planning', () => {
  it('respecte les horaires, y compris après minuit', () => {
    for (const s of suggestions()) {
      if (s.activity.id === 'a3') expect(fmtTime(s.start) <= '10:30').toBe(true);
      if (s.activity.id === 'a4') expect(fmtTime(s.start)).toMatch(/^(2[2-3]|00):/);
    }
    expect(suggestions().some((s) => s.activity.id === 'a4')).toBe(true);
  });

  it('une activité validée pour tous devient un pilier', () => {
    const s = demoTrip();
    Object.assign(s.activities[0], { status: 'validated', scheduledStart: '2027-07-11T10:00' });
    expect(buildPlan(s).steps.map((x) => x.anchor.id)).toContain('a1');
    expect(suggestions(s).some((x) => x.activity.id === 'a1')).toBe(false);
  });

  it('une activité de sous-groupe ne coupe pas le tronc mais bloque ses participants', () => {
    const s = demoTrip();
    Object.assign(s.activities[1], { status: 'validated', scheduledStart: '2027-07-11T10:00' });
    const plan = buildPlan(s);
    expect(plan.steps.map((x) => x.anchor.id)).not.toContain('a2');
    const day = plan.steps.flatMap((x) => x.segments).find((g) => g.branches.length)!;
    expect(fmtTime(day.suggestions.find((x) => x.activity.id === 'a1')!.start)).toBe('14:00');
  });
});

describe('budget', () => {
  it('déduit les piliers et les pastilles', () => {
    expect(remainingBudgets(demoTrip())).toEqual({ p1: 190, p2: 90, p3: 85 });
  });
});

describe('partage', () => {
  it('fusionne les votes des deux amis et conserve les suppressions', () => {
    const a = demoTrip();
    const b = structuredClone(a);
    a.activities[0].votes.p1 = { wants: true, updatedAt: 5 };
    b.activities[0].votes.p2 = { wants: true, updatedAt: 6 };
    b.activities = b.activities.filter((x) => x.id !== 'a3');
    b.deleted.a3 = 7;
    const m = mergeTrips(a, b);
    expect(Object.keys(m.activities[0].votes).sort()).toEqual(['p1', 'p2']);
    expect(m.activities.map((x) => x.id)).not.toContain('a3');
  });

  it("relit son propre export et refuse le reste", () => {
    const s = demoTrip();
    expect(parseTrip(JSON.stringify(s))).toEqual(s);
    expect(() => parseTrip('{"schemaVersion":1}')).toThrow();
  });
});
