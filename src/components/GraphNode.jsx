import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Sparkles, StickyNote } from 'lucide-react';
import { getPlatformConfig } from '../utils/platforms';

function getGlyph(card) {
  if (card.type === 'idea') return { Icon: Sparkles, color: '#6a3fe0' };
  if (card.type === 'note') return { Icon: StickyNote, color: '#0d9488' };
  const platform = getPlatformConfig(card.platform);
  return { Icon: platform.icon, color: platform.color };
}

/** Compact card used in graph view: just an icon and a title. */
function GraphNode({ data }) {
  const { card } = data;
  const { Icon, color } = getGlyph(card);

  return (
    <div className="graph-node" data-card-id={card.id} title={card.title || card.url || ''}>
      <Handle type="target" position={Position.Top} className="graph-handle" isConnectable={false} />
      <Handle type="source" position={Position.Top} className="graph-handle" isConnectable={false} />
      <span className="graph-node-icon" style={{ color }}><Icon size={13} /></span>
      <span className="graph-node-title">{card.title || card.url || 'Untitled'}</span>
    </div>
  );
}

export default memo(GraphNode);
