import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { Activity } from '../types';
import { useStore } from '../store';
import { remainingBudgets, targetIds } from '../lib/budget';
import { CARD_W, type ActivityNode, type AnchorNode, type GapNode } from '../lib/flow';
import { fmtDateTime, fmtDay, fmtDuration, fmtTime, fromMin, toMin } from '../lib/time';

const action = 'rounded border border-current px-1.5 py-0.5 text-xs hover:bg-black/5';

const Handles = () => (
  <>
    <Handle type="target" position={Position.Top} className="!opacity-0" />
    <Handle type="source" id="bottom" position={Position.Bottom} className="!opacity-0" />
    <Handle type="source" id="left" position={Position.Left} className="!opacity-0" />
    <Handle type="source" id="right" position={Position.Right} className="!opacity-0" />
  </>
);

/** Fond neutre si pour tous, couleur du participant si un seul, bandes si sous-groupe. */
function useAudience(a: Activity | undefined) {
  const trip = useStore((s) => s.trip);
  if (!a) return { label: '', border: '#94a3b8', background: '#ffffff' };
  const ids = targetIds(a, trip);
  const people = trip.participants.filter((p) => ids.includes(p.id));
  if (a.targets === 'all' || people.length === trip.participants.length) {
    return { label: 'Pour tous', border: '#475569', background: '#ffffff' };
  }
  const stripes = people.map((p, i) => `${p.color} ${(i / people.length) * 100}% ${((i + 1) / people.length) * 100}%`);
  return {
    label: `Pour ${people.map((p) => p.name).join(', ') || 'personne'}`,
    border: people[0]?.color ?? '#94a3b8',
    background: people.length
      ? `linear-gradient(90deg, ${stripes.join(', ')}) top / 100% 8px no-repeat, ${people.length === 1 ? `${people[0].color}14` : '#ffffff'}`
      : '#ffffff',
  };
}

function ScheduleControls({ a }: { a: Activity }) {
  const setStatus = useStore((s) => s.setStatus);
  return (
    <div className="nodrag nopan mt-2 space-y-1">
      <input type="datetime-local" aria-label="Horaire prévu" className="w-full rounded border border-slate-300 bg-white px-1 text-xs text-slate-900"
        value={a.scheduledStart ?? ''} onChange={(e) => e.target.value && setStatus(a.id, a.status, e.target.value.slice(0, 16))} />
      <div className="flex justify-center gap-1">
        <button className={action} onClick={() => setStatus(a.id, a.status === 'done' ? 'validated' : 'done')}>
          {a.status === 'done' ? 'Pas encore faite' : 'Déjà faite'}
        </button>
        <button className={action} onClick={() => setStatus(a.id, 'idea')}>Retirer</button>
      </div>
    </div>
  );
}

export function AnchorCard({ data }: NodeProps<AnchorNode>) {
  const trip = useStore((s) => s.trip);
  const pillar = trip.pillars.find((p) => p.id === data.anchorId);
  const activity = trip.activities.find((a) => a.id === data.anchorId);
  const done = activity?.status === 'done';
  const title = pillar?.title ?? activity?.name
    ?? (data.kind === 'arrival' ? `Arrivée ${trip.config.destination}` : 'Départ');
  const place = pillar?.place ?? activity?.place;
  return (
    <div style={{ width: CARD_W }}
      className={`rounded-2xl border-2 p-3 text-center shadow ${done ? 'border-slate-400 bg-slate-200 text-slate-500' : 'border-red-600 bg-red-50 text-red-900'}`}>
      <Handles />
      <div className="font-semibold">{title}</div>
      <div className="text-xs">
        {fmtDateTime(data.start)}{data.end > data.start && ` – ${fmtTime(data.end)}`}
        {place && ` · ${place}`}
      </div>
      {activity && <ScheduleControls a={activity} />}
    </div>
  );
}

export function GapCard({ data }: NodeProps<GapNode>) {
  return (
    <div style={{ width: CARD_W }} className="rounded-full border border-dashed border-slate-400 bg-slate-50 px-3 py-1.5 text-center text-xs text-slate-600">
      <Handles />
      <b>{fmtDay(data.start)}</b> · libre {fmtTime(data.start)} – {fmtTime(data.end)}{fmtDay(data.end) !== fmtDay(data.start) && ' (+1 j)'}
      <div>{data.count} idée{data.count > 1 ? 's' : ''} possible{data.count > 1 ? 's' : ''}</div>
    </div>
  );
}

export function ActivityCard({ data }: NodeProps<ActivityNode>) {
  const trip = useStore((s) => s.trip);
  const toggleVote = useStore((s) => s.toggleVote);
  const setStatus = useStore((s) => s.setStatus);
  const a = trip.activities.find((x) => x.id === data.activityId);
  const audience = useAudience(a);
  if (!a) return null;
  const rest = remainingBudgets(trip);
  const done = a.status === 'done';
  const ids = targetIds(a, trip);
  const start = data.branch ? toMin(a.scheduledStart!) : data.start;

  return (
    <div style={{ width: CARD_W, borderColor: done ? '#94a3b8' : audience.border, background: done ? '#e2e8f0' : audience.background }}
      className={`rounded-xl border-2 p-3 pt-4 text-slate-900 shadow-sm ${done ? 'opacity-60 grayscale' : ''}`}>
      <Handles />
      <div className="font-semibold leading-tight">{a.name}</div>
      <div className="text-xs text-slate-600">
        {a.place && `${a.place} · `}{fmtDuration(a.durationMin)} · {a.pricePerPerson} €
        {a.window && ` · ${a.window.from}–${a.window.to}`}
      </div>
      <div className="text-xs text-slate-600">{audience.label}</div>
      {data.branch ? (
        <>
          <div className="mt-1 text-xs font-medium">{done ? 'Déjà faite' : `Validée · ${fmtDateTime(start)}`}</div>
          <ScheduleControls a={a} />
        </>
      ) : (
        <div className="nodrag nopan">
          <div className="my-2 flex flex-wrap gap-1">
            {trip.participants.filter((p) => ids.includes(p.id)).map((p) => {
              const wants = !!a.votes[p.id]?.wants;
              const broke = !wants && a.pricePerPerson > rest[p.id];
              return (
                <button key={p.id} disabled={broke} aria-pressed={wants} onClick={() => toggleVote(a.id, p.id)}
                  title={`${p.name} : reste ${rest[p.id]} €${broke ? ' (insuffisant)' : ''}`}
                  style={{ borderColor: p.color, background: wants ? p.color : '#fff', color: wants ? '#fff' : p.color }}
                  className="h-7 w-7 rounded-full border-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-30">
                  {p.name.slice(0, 1).toUpperCase() || '?'}
                </button>
              );
            })}
          </div>
          <div className="mb-1 text-xs text-slate-500">Possible dès {fmtTime(start)}</div>
          <div className="flex gap-1">
            <button className={action} onClick={() => setStatus(a.id, 'validated', fromMin(start))}>Valider</button>
            <button className={action} onClick={() => setStatus(a.id, 'done', fromMin(start))}>Déjà faite</button>
          </div>
        </div>
      )}
    </div>
  );
}
