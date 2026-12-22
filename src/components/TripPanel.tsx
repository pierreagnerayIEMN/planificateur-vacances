import { useStore } from '../store';
import { newId } from '../lib/io';
import { remainingBudgets } from '../lib/budget';
import { Field, Section, button, input } from './ui';

const COLORS = ['#2563eb', '#16a34a', '#d97706', '#9333ea', '#db2777', '#0891b2', '#65a30d', '#475569'];

export function ConfigPanel() {
  const config = useStore((s) => s.trip.config);
  const setConfig = useStore((s) => s.setConfig);
  return (
    <Section title="Voyage" open>
      <Field label="Destination">
        <input className={input} value={config.destination} onChange={(e) => setConfig({ destination: e.target.value })} />
      </Field>
      {(['arrival', 'departure'] as const).map((k) => (
        <Field key={k} label={k === 'arrival' ? 'Arrivée sur place' : 'Départ'}>
          <input type="datetime-local" className={input} value={config[k]}
            onChange={(e) => e.target.value && setConfig({ [k]: e.target.value.slice(0, 16) })} />
        </Field>
      ))}
      <div className="grid grid-cols-2 gap-2">
        {(['dayStart', 'dayEnd'] as const).map((k) => (
          <Field key={k} label={k === 'dayStart' ? 'Journées de' : 'à'}>
            <input type="time" className={input} value={config[k]}
              onChange={(e) => e.target.value && setConfig({ [k]: e.target.value })} />
          </Field>
        ))}
      </div>
    </Section>
  );
}

export function ParticipantsPanel() {
  const trip = useStore((s) => s.trip);
  const save = useStore((s) => s.save);
  const remove = useStore((s) => s.remove);
  const rest = remainingBudgets(trip);

  const add = () =>
    save('participants', {
      id: newId(), name: `Ami ${trip.participants.length + 1}`,
      color: COLORS[trip.participants.length % COLORS.length],
      maxBudget: 200, departurePlace: '', departureAt: '', updatedAt: 0,
    });

  return (
    <Section title={`Participants (${trip.participants.length})`} open>
      {trip.participants.map((p) => (
        <div key={p.id} className="space-y-1 rounded-lg border border-slate-200 p-2">
          <div className="flex items-center gap-2">
            <input type="color" aria-label="Couleur" className="h-7 w-8 shrink-0" value={p.color}
              onChange={(e) => save('participants', { ...p, color: e.target.value })} />
            <input aria-label="Nom" className={input} value={p.name}
              onChange={(e) => save('participants', { ...p, name: e.target.value })} />
            <button className={button} aria-label={`Supprimer ${p.name}`}
              onClick={() => confirm(`Supprimer ${p.name} ?`) && remove('participants', p.id)}>✕</button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Budget max (€)">
              <input type="number" min={0} className={input} value={p.maxBudget}
                onChange={(e) => save('participants', { ...p, maxBudget: Math.max(0, Number(e.target.value)) })} />
            </Field>
            <Field label="Part de">
              <input className={input} value={p.departurePlace}
                onChange={(e) => save('participants', { ...p, departurePlace: e.target.value })} />
            </Field>
          </div>
          <Field label="Heure de départ">
            <input type="datetime-local" className={input} value={p.departureAt}
              onChange={(e) => save('participants', { ...p, departureAt: e.target.value.slice(0, 16) })} />
          </Field>
          <p className={`text-xs ${rest[p.id] < 0 ? 'font-semibold text-red-600' : 'text-slate-600'}`}>
            Reste {rest[p.id]} € sur {p.maxBudget} €
          </p>
        </div>
      ))}
      <button className={button} onClick={add}>+ Ajouter un participant</button>
    </Section>
  );
}
