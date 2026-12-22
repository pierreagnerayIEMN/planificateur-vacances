import { useRef, type ChangeEvent } from 'react';
import { useStore } from '../store';
import { emptyTrip, mergeTrips, parseTrip } from '../lib/io';
import { demoTrip } from '../lib/demo';
import { button, primary } from './ui';

export function Toolbar() {
  const trip = useStore((s) => s.trip);
  const replace = useStore((s) => s.replace);
  const file = useRef<HTMLInputElement>(null);
  const isEmpty = !trip.participants.length && !trip.pillars.length && !trip.activities.length;

  const exportJson = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(trip, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `voyage-${trip.config.destination.replace(/[^\p{L}\p{N}]+/gu, '-') || 'sans-nom'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const picked = input.files?.[0];
    if (!picked) return;
    try {
      const other = parseTrip(await picked.text());
      const current = useStore.getState().trip;
      if (other.tripId === current.tripId) replace(mergeTrips(current, other));
      else if (isEmpty || confirm("C'est un autre voyage. Remplacer le voyage actuel ?")) replace(other);
    } catch (err) {
      alert(err instanceof SyntaxError ? "Ce fichier n'est pas du JSON." : (err as Error).message);
    }
    input.value = '';
  };

  return (
    <header className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-3 py-2">
      <h1 className="mr-auto text-base font-semibold">
        Vacances en groupe{trip.config.destination && ` · ${trip.config.destination}`}
      </h1>
      <button className={button} onClick={() => (isEmpty || confirm('Remplacer le voyage actuel par l\'exemple ?')) && replace(demoTrip())}>Exemple</button>
      <button className={button} onClick={() => confirm('Effacer le voyage actuel ?') && replace(emptyTrip())}>Nouveau</button>
      <button className={button} onClick={() => file.current?.click()}>Importer un voyage</button>
      <button className={primary} onClick={exportJson}>Exporter (JSON)</button>
      <input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={importJson} />
    </header>
  );
}
