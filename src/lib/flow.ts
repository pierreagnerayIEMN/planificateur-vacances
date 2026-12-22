import type { Edge, Node } from '@xyflow/react';
import type { Id } from '../types';
import type { Plan } from './schedule';

export type AnchorNode = Node<{ anchorId: Id; kind: string; start: number; end: number }, 'anchor'>;
export type GapNode = Node<{ start: number; end: number; count: number }, 'gap'>;
export type ActivityNode = Node<{ activityId: Id; start: number; branch: boolean }, 'activity'>;
export type TripNode = AnchorNode | GapNode | ActivityNode;

export const CARD_W = 270;
const CARD_H = 250;
/** Deux colonnes de chaque côté du tronc central. */
const COLUMNS = [-CARD_W - 40, CARD_W + 40, -2 * CARD_W - 60, 2 * CARD_W + 60];

/** Transforme le planning en nœuds et arêtes React Flow (disposition verticale). */
export function toFlow(plan: Plan): { nodes: TripNode[]; edges: Edge[] } {
  const nodes: TripNode[] = [];
  const edges: Edge[] = [];
  let y = 0;
  let previous: string | null = null;

  const link = (source: string, target: string, sourceHandle = 'bottom', dashed = false) =>
    edges.push({
      id: `${source}>${target}`, source, target, sourceHandle, type: 'smoothstep',
      style: dashed ? { strokeDasharray: '5 4' } : { strokeWidth: 2 },
    });

  const spine = (node: TripNode, height: number) => {
    nodes.push(node);
    if (previous) link(previous, node.id);
    previous = node.id;
    y += height;
  };

  for (const { anchor, segments } of plan.steps) {
    spine({
      id: anchor.id, type: 'anchor', position: { x: 0, y },
      data: { anchorId: anchor.id, kind: anchor.kind, start: anchor.start, end: anchor.end },
    }, anchor.kind === 'activity' ? 230 : 150);

    for (const seg of segments) {
      const gapId = `gap-${seg.start}`;
      const cards = [
        ...seg.branches.map((a) => ({ a, start: 0, branch: true })),
        ...seg.suggestions.map((s) => ({ a: s.activity, start: s.start, branch: false })),
      ];
      const top = y;
      spine({
        id: gapId, type: 'gap', position: { x: 0, y },
        data: { start: seg.start, end: seg.end, count: seg.suggestions.length },
      }, Math.max(120, 60 + Math.ceil(cards.length / 4) * CARD_H));

      cards.forEach(({ a, start, branch }, i) => {
        const id = `${gapId}-${a.id}`;
        const x = COLUMNS[i % 4];
        nodes.push({
          id, type: 'activity', position: { x, y: top + 50 + Math.floor(i / 4) * CARD_H },
          data: { activityId: a.id, start, branch },
        });
        link(gapId, id, x < 0 ? 'left' : 'right', !branch);
      });
    }
  }
  return { nodes, edges };
}
