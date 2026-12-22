import { useStore } from './store';
import { Toolbar } from './components/Toolbar';
import { ConfigPanel, ParticipantsPanel } from './components/TripPanel';
import { ActivitiesPanel, PillarsPanel } from './components/EventForms';
import { Diagram } from './components/Diagram';

export default function App() {
  const tripId = useStore((s) => s.trip.tripId);
  return (
    <div className="flex h-dvh flex-col bg-white text-slate-900">
      <Toolbar />
      <div className="flex min-h-0 flex-1 flex-col-reverse md:flex-row">
        {/* La clé réinitialise les formulaires quand on change de voyage. */}
        <nav key={tripId} className="h-1/2 overflow-y-auto border-slate-200 md:h-auto md:w-80 md:border-r">
          <ConfigPanel />
          <ParticipantsPanel />
          <PillarsPanel />
          <ActivitiesPanel />
        </nav>
        <main className="min-h-0 flex-1">
          <Diagram key={tripId} />
        </main>
      </div>
    </div>
  );
}
