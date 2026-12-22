import { useMemo } from 'react';
import { Background, Controls, ReactFlow } from '@xyflow/react';
import { useStore } from '../store';
import { buildPlan } from '../lib/schedule';
import { toFlow } from '../lib/flow';
import { ActivityCard, AnchorCard, GapCard } from './nodes';

const nodeTypes = { anchor: AnchorCard, gap: GapCard, activity: ActivityCard };

export function Diagram() {
  const trip = useStore((s) => s.trip);
  const plan = useMemo(() => buildPlan(trip), [trip]);
  const { nodes, edges } = useMemo(() => toFlow(plan), [plan]);

  return (
    <div className="relative h-full w-full">
      <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} nodesDraggable={false} nodesConnectable={false}
        defaultViewport={{ x: 500, y: 30, zoom: 0.75 }} minZoom={0.15} zoomOnDoubleClick={false}
        onInit={(flow) => flow.fitView({ nodes: flow.getNodes().slice(0, 6), maxZoom: 0.9 })}>
        <Background />
        <Controls showInteractive={false} />
      </ReactFlow>
      {(plan.warnings.length > 0 || plan.unplaced.length > 0) && (
        <aside className="absolute right-2 top-2 max-h-48 max-w-xs overflow-auto rounded-lg border border-amber-300 bg-amber-50 p-2 text-xs">
          {plan.warnings.map((w) => <p key={w}>⚠ {w}</p>)}
          {plan.unplaced.map((u) => <p key={u.activity.id}><b>{u.activity.name}</b> non placée : {u.reason}</p>)}
        </aside>
      )}
    </div>
  );
}
