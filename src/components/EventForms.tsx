import { useState, type FormEvent } from 'react';
import type { Activity, Pillar } from '../types';
import { useStore } from '../store';
import { newId } from '../lib/io';
import { fmtDateTime, fmtDuration, toMin } from '../lib/time';
import { Field, Section, button, input, primary } from './ui';

const emptyPillar = (start: string): Pillar => ({
  id: '', title: '', place: '', start, durationMin: 120, pricePerPerson: 0, updatedAt: 0,
});

export function PillarsPanel() {
  const { pillars, config } = useStore((s) => s.trip);
  const save = useStore((s) => s.save);
  const remove = useStore((s) => s.remove);
  const [draft, setDraft] = useState<Pillar | null>(null);
  const p = draft ?? emptyPillar(config.arrival);
  const set = (patch: Partial<Pillar>) => setDraft({ ...p, ...patch });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    save('pillars', { ...p, id: p.id || newId() });
    setDraft(null);
  };

  return (
    <Section title={`Piliers (${pillars.length})`}>
      <ul className="space-y-1">
        {[...pillars].sort((a, b) => a.start.localeCompare(b.start)).map((x) => (
          <li key={x.id} className="flex items-center gap-1 text-sm">
            <span className="flex-1">{x.title} · <span className="text-slate-500">{fmtDateTime(toMin(x.start))}</span></span>
            <button className={button} aria-label={`Modifier ${x.title}`} onClick={() => setDraft(x)}>✎</button>
            <button className={button} aria-label={`Supprimer ${x.title}`} onClick={() => remove('pillars', x.id)}>✕</button>
          </li>
        ))}
      </ul>
      <form onSubmit={submit} className="space-y-2">
        <Field label="Nom"><input required className={input} value={p.title} onChange={(e) => set({ title: e.target.value })} /></Field>
        <Field label="Lieu"><input className={input} value={p.place} onChange={(e) => set({ place: e.target.value })} /></Field>
        <Field label="Date et heure">
          <input required type="datetime-local" className={input} value={p.start} onChange={(e) => set({ start: e.target.value.slice(0, 16) })} />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Durée (min)">
            <input required type="number" min={15} max={1440} step={15} className={input} value={p.durationMin} onChange={(e) => set({ durationMin: Number(e.target.value) })} />
          </Field>
          <Field label="Prix / pers. (€)">
            <input type="number" min={0} step="any" className={input} value={p.pricePerPerson} onChange={(e) => set({ pricePerPerson: Number(e.target.value) })} />
          </Field>
        </div>
        <button className={primary}>{p.id ? 'Enregistrer' : 'Ajouter le pilier'}</button>
        {draft && <button type="button" className={`${button} ml-2`} onClick={() => setDraft(null)}>Annuler</button>}
      </form>
    </Section>
  );
}

const emptyActivity = (): Activity => ({
  id: '', name: '', place: '', durationMin: 120, pricePerPerson: 0, window: null, targets: 'all',
  addedBy: null, status: 'idea', scheduledStart: null, votes: {}, updatedAt: 0,
});

export function ActivitiesPanel() {
  const { activities, participants } = useStore((s) => s.trip);
  const save = useStore((s) => s.save);
  const remove = useStore((s) => s.remove);
  const [a, setA] = useState<Activity>(emptyActivity);
  const set = (patch: Partial<Activity>) => setA({ ...a, ...patch });
  const targets = a.targets === 'all' ? participants.map((p) => p.id) : a.targets;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    // En modification, on garde les votes et le statut actuels, pas ceux de l'ouverture du formulaire.
    const current = activities.find((x) => x.id === a.id);
    save('activities', {
      ...a, id: a.id || newId(),
      ...(current && { votes: current.votes, status: current.status, scheduledStart: current.scheduledStart }),
    });
    setA({ ...emptyActivity(), addedBy: a.addedBy });
  };

  return (
    <Section title={`Catalogue d'activités (${activities.length})`} open>
      <form onSubmit={submit} className="space-y-2">
        <Field label="Nom"><input required className={input} value={a.name} onChange={(e) => set({ name: e.target.value })} /></Field>
        <Field label="Lieu"><input className={input} value={a.place} onChange={(e) => set({ place: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Durée (min)">
            <input required type="number" min={15} max={1440} step={15} className={input} value={a.durationMin} onChange={(e) => set({ durationMin: Number(e.target.value) })} />
          </Field>
          <Field label="Prix / pers. (€)">
            <input type="number" min={0} step="any" className={input} value={a.pricePerPerson} onChange={(e) => set({ pricePerPerson: Number(e.target.value) })} />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={!!a.window} onChange={(e) => set({ window: e.target.checked ? { from: '09:00', to: '12:00' } : null })} />
          Contrainte horaire
        </label>
        {a.window && (
          <div className="grid grid-cols-2 gap-2">
            {(['from', 'to'] as const).map((k) => (
              <Field key={k} label={k === 'from' ? 'Ouvre à' : 'Ferme à'}>
                <input required type="time" className={input} value={a.window![k]} onChange={(e) => set({ window: { ...a.window!, [k]: e.target.value } })} />
              </Field>
            ))}
          </div>
        )}
        <fieldset className="text-sm">
          <legend className="text-xs font-medium text-slate-600">Pour qui ?</legend>
          <label className="mr-3 inline-flex items-center gap-1">
            <input type="checkbox" checked={a.targets === 'all'} onChange={(e) => set({ targets: e.target.checked ? 'all' : [] })} /> Tous
          </label>
          {a.targets !== 'all' && participants.map((p) => (
            <label key={p.id} className="mr-3 inline-flex items-center gap-1" style={{ color: p.color }}>
              <input type="checkbox" checked={targets.includes(p.id)}
                onChange={(e) => set({ targets: e.target.checked ? [...targets, p.id] : targets.filter((x) => x !== p.id) })} />
              {p.name}
            </label>
          ))}
        </fieldset>
        <Field label="Proposée par">
          <select className={input} value={a.addedBy ?? ''} onChange={(e) => set({ addedBy: e.target.value || null })}>
            <option value="">—</option>
            {participants.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
        <button className={primary}>{a.id ? 'Enregistrer' : "Ajouter l'idée"}</button>
        {a.id && <button type="button" className={`${button} ml-2`} onClick={() => setA(emptyActivity())}>Annuler</button>}
      </form>
      <ul className="space-y-1">
        {activities.map((x) => (
          <li key={x.id} className="flex items-center gap-1 text-sm">
            <span className="flex-1">
              {x.name} · <span className="text-slate-500">{fmtDuration(x.durationMin)}, {x.pricePerPerson} €
              {x.addedBy && `, par ${participants.find((p) => p.id === x.addedBy)?.name ?? '?'}`}</span>
            </span>
            <button className={button} aria-label={`Modifier ${x.name}`} onClick={() => setA(x)}>✎</button>
            <button className={button} aria-label={`Supprimer ${x.name}`} onClick={() => remove('activities', x.id)}>✕</button>
          </li>
        ))}
      </ul>
    </Section>
  );
}
