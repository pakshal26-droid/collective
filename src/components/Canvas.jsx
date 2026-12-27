import { useRef, useCallback, useEffect, useState, useMemo } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  NodeToolbar,
  BaseEdge,
  Position,
  SelectionMode,
  getViewportForBounds,
  useNodesInitialized,
  useNodesState,
  useReactFlow,
  useViewport,
} from '@xyflow/react';
import '@xyflow/react/dist/base.css';
import { ZoomIn, ZoomOut, Maximize2, Layout, LassoSelect, GitFork } from 'lucide-react';
import Card from './Card';
import GraphNode from './GraphNode';
import { createGraphLayout, freeNeighbourhood, getVisibleLinks } from '../utils/graphLayout';

const MIN_ZOOM = 0.08;
const MAX_ZOOM = 2;
const GLIDE_MS = 600; // keep in sync with .canvas-gliding in index.css
const CENTER_ORIGIN = [0.5, 0.5];
const TOP_LEFT_ORIGIN = [0, 0];
const DEFAULT_POSITION = { x: 200, y: 200 };
const NO_IDEAS = { open: false, loading: false, ideas: [], error: '' };

const motionMs = (ms) =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms;

function SoftEdge({ id, sourceX, sourceY, targetX, targetY, style }) {
  // Bow the line slightly, perpendicular to its direction
  const cx = (sourceX + targetX) / 2 - (targetY - sourceY) * 0.08;
  const cy = (sourceY + targetY) / 2 + (targetX - sourceX) * 0.08;
  return (
    <BaseEdge
      id={id}
      path={`M ${sourceX} ${sourceY} Q ${cx} ${cy} ${targetX} ${targetY}`}
      style={style}
    />
  );
}

const nodeTypes = { card: Card, graph: GraphNode };
const edgeTypes = { soft: SoftEdge };

function matchesQuery(card, q) {
  const summary = typeof card.summary === 'string' ? card.summary : card.summary?.summary;
  return [card.title, card.description, summary, card.platform, ...(card.tags || [])]
    .some(text => text?.toLowerCase?.().includes(q));
}

function CanvasControls({ graphMode, onToggleGraph, lassoMode, onToggleLasso }) {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const { zoom } = useViewport();

  return (
    <div className="zoom-controls">
      <button className={`zoom-btn ${graphMode ? 'graph-active' : ''}`} onClick={onToggleGraph} title="Knowledge graph">
        <GitFork size={14} />
      </button>
      <button className={`zoom-btn ${lassoMode ? 'mode-active' : ''}`} onClick={onToggleLasso} title="Select cards (or hold Shift and drag)">
        <LassoSelect size={14} />
      </button>
      <button className="zoom-btn" onClick={() => zoomOut({ duration: motionMs(200) })} title="Zoom out">
        <ZoomOut size={16} />
      </button>
      <span className="zoom-level">{Math.round(zoom * 100)}%</span>
      <button className="zoom-btn" onClick={() => zoomIn({ duration: motionMs(200) })} title="Zoom in">
        <ZoomIn size={16} />
      </button>
      <button
        className="zoom-btn"
        onClick={() => fitView({ duration: motionMs(450), padding: '6%', maxZoom: 1 })}
        title="Fit everything on screen"
      >
        <Maximize2 size={14} />
      </button>
    </div>
  );
}

function CanvasInner({ cards, searchQuery, onPositionChange, onTagUpdate, onDelete, onCardClick, onCreateIdeaCard, graphMode, connections, onToggleGraph, authToken, activeCollectionId }) {
  const { fitView, getViewport, setViewport, setNodes: patchNodes } = useReactFlow();
  const nodesInitialized = useNodesInitialized();
  const containerRef = useRef(null);
  const layoutRef = useRef(null);
  const canvasViewportRef = useRef(null);
  const wasGraphRef = useRef(false);
  const hasFittedRef = useRef(false);
  const draggingRef = useRef(false);
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [gliding, setGliding] = useState(false);
  const [hoveredId, setHoveredId] = useState(null);
  const [lassoMode, setLassoMode] = useState(false);
  const [ideaPicker, setIdeaPicker] = useState(NO_IDEAS);

  const fadedIds = useMemo(() => {
    const q = searchQuery?.toLowerCase();
    return new Set(q ? cards.filter(c => !matchesQuery(c, q)).map(c => c.id) : []);
  }, [cards, searchQuery]);

  // Changes only when cards are added or removed, not when they are edited
  const idsKey = cards.map(c => c.id).join('|');
  const links = useMemo(
    () => getVisibleLinks(connections, new Set(idsKey.split('|'))),
    [connections, idsKey],
  );

  // --- Graph layout: settle off-screen, then glide there. Never saved. ---
  useEffect(() => {
    if (!graphMode || !idsKey) {
      layoutRef.current = null;
      return undefined;
    }
    const seeds = new Map();
    const previous = layoutRef.current?.nodesById;
    cards.forEach(c => {
      const known = previous?.get(c.id);
      if (known) seeds.set(c.id, { x: known.x, y: known.y });
    });
    const layout = createGraphLayout(cards.map(c => c.id), links, seeds);
    layoutRef.current = layout;

    // Only runs while a node is being dragged, and until the web settles again
    layout.simulation.on('tick', () => {
      // Skip moves under half a screen pixel: nobody can see them, and in a big
      // web they are most of the work
      const minMove = 0.5 / getViewport().zoom;
      patchNodes(current => current.map(n => {
        const point = layout.nodesById.get(n.id);
        if (!point || n.dragging) return n;
        if (Math.abs(point.x - n.position.x) < minMove && Math.abs(point.y - n.position.y) < minMove) return n;
        return { ...n, position: { x: point.x, y: point.y } };
      }));
    });
    return () => layout.simulation.stop();
    // `cards` is covered by idsKey: edits must not restart the layout
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graphMode, idsKey, links, patchNodes, getViewport]);

  // --- Keep React Flow's nodes in step with the cards ---
  useEffect(() => {
    const layout = graphMode ? layoutRef.current : null;
    setNodes(current => {
      const existing = new Map(current.map(n => [n.id, n]));
      return cards.map(card => {
        const prev = existing.get(card.id);
        const point = layout?.nodesById.get(card.id);
        let position = card.position || DEFAULT_POSITION;
        if (point) position = { x: point.x, y: point.y };
        if (prev?.dragging) position = prev.position;
        const sameData = prev && prev.data.card === card
          && prev.data.onTagUpdate === onTagUpdate && prev.data.onDelete === onDelete;
        return {
          ...prev,
          id: card.id,
          type: graphMode ? 'graph' : 'card',
          origin: graphMode ? CENTER_ORIGIN : TOP_LEFT_ORIGIN,
          position,
          data: sameData ? prev.data : { card, onTagUpdate, onDelete },
        };
      });
    });
  }, [cards, graphMode, links, onTagUpdate, onDelete, setNodes]);

  // --- Glide between canvas and graph ---
  useEffect(() => {
    if (wasGraphRef.current === graphMode) return undefined;
    wasGraphRef.current = graphMode;
    const duration = motionMs(GLIDE_MS);

    if (graphMode) {
      canvasViewportRef.current = getViewport();
      const points = [...(layoutRef.current?.nodesById.values() || [])];
      const rect = containerRef.current?.getBoundingClientRect();
      if (points.length > 0 && rect) {
        const xs = points.map(p => p.x);
        const ys = points.map(p => p.y);
        const x = Math.min(...xs) - 110;
        const y = Math.min(...ys) - 40;
        const bounds = { x, y, width: Math.max(...xs) + 110 - x, height: Math.max(...ys) + 40 - y };
        setViewport(getViewportForBounds(bounds, rect.width, rect.height, MIN_ZOOM, 1.1, '6%'), { duration });
      }
    } else if (canvasViewportRef.current) {
      setViewport(canvasViewportRef.current, { duration });
    }

    setHoveredId(null);
    setGliding(true);
    const timer = setTimeout(() => setGliding(false), duration + 50);
    return () => clearTimeout(timer);
  }, [graphMode, getViewport, setViewport]);

  // Bring saved cards into view once, on first load
  useEffect(() => {
    if (!nodesInitialized || hasFittedRef.current || graphMode || nodes.length === 0) return;
    hasFittedRef.current = true;
    fitView({ padding: '6%', maxZoom: 1 });
  }, [nodesInitialized, nodes.length, graphMode, fitView]);

  // --- Hover highlight + search fade ---
  const litIds = useMemo(() => {
    if (!graphMode || !hoveredId) return null;
    const lit = new Set([hoveredId]);
    links.forEach(l => {
      if (l.source === hoveredId) lit.add(l.target);
      if (l.target === hoveredId) lit.add(l.source);
    });
    return lit;
  }, [graphMode, hoveredId, links]);

  const displayNodes = useMemo(() => {
    if (!litIds && fadedIds.size === 0) return nodes;
    return nodes.map(n => {
      if (fadedIds.has(n.id)) return { ...n, className: 'node-faded' };
      if (litIds && !litIds.has(n.id)) return { ...n, className: 'node-dimmed' };
      return n;
    });
  }, [nodes, litIds, fadedIds]);

  const edges = useMemo(() => {
    if (!graphMode) return [];
    return links
      .filter(l => !fadedIds.has(l.source) && !fadedIds.has(l.target))
      .map(l => {
        const lit = hoveredId && (l.source === hoveredId || l.target === hoveredId);
        return {
          id: l.id,
          source: l.source,
          target: l.target,
          type: 'soft',
          className: hoveredId ? (lit ? 'edge-lit' : 'edge-dimmed') : '',
          style: { strokeWidth: 0.8 + l.similarity },
        };
      });
  }, [graphMode, links, fadedIds, hoveredId]);

  // --- Dragging ---
  const handleDragStart = useCallback((_event, _node, dragged) => {
    draggingRef.current = true;
    const layout = layoutRef.current;
    if (!layout) return;
    freeNeighbourhood(layout.nodesById, links, dragged.map(n => n.id));
    dragged.forEach(n => {
      const point = layout.nodesById.get(n.id);
      if (point) { point.fx = n.position.x; point.fy = n.position.y; }
    });
    layout.simulation.alphaTarget(0.25).restart();
  }, [links]);

  const handleDrag = useCallback((_event, _node, dragged) => {
    const layout = layoutRef.current;
    if (!layout) return;
    dragged.forEach(n => {
      const point = layout.nodesById.get(n.id);
      if (point) { point.fx = n.position.x; point.fy = n.position.y; }
    });
  }, []);

  const handleDragStop = useCallback((_event, _node, dragged) => {
    draggingRef.current = false;
    const layout = layoutRef.current;
    if (layout) {
      dragged.forEach(n => {
        const point = layout.nodesById.get(n.id);
        if (point) { point.fx = null; point.fy = null; }
      });
      layout.simulation.alphaTarget(0);
      return;
    }
    dragged.forEach(n => onPositionChange(n.id, n.position));
  }, [onPositionChange]);

  const handleSelectionDragStart = useCallback((e, dragged) => handleDragStart(e, null, dragged), [handleDragStart]);
  const handleSelectionDrag = useCallback((e, dragged) => handleDrag(e, null, dragged), [handleDrag]);
  const handleSelectionDragStop = useCallback((e, dragged) => handleDragStop(e, null, dragged), [handleDragStop]);

  const handleNodeClick = useCallback((e, node) => {
    if (lassoMode || e.shiftKey || e.metaKey || e.ctrlKey) return;
    if (e.target.closest('a, button, input, .card-tag')) return;
    onCardClick?.(node.data.card);
  }, [lassoMode, onCardClick]);

  // --- Selection → AI ideas ---
  const selectedCardIds = useMemo(() => nodes.filter(n => n.selected).map(n => n.id), [nodes]);
  const showCombine = selectedCardIds.length > (lassoMode ? 0 : 1);

  const handleCombineWithAI = async () => {
    if (selectedCardIds.length === 0) return;
    setIdeaPicker({ open: true, loading: true, ideas: [], error: '' });
    try {
      const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3001';
      const response = await fetch(`${API_BASE}/api/synthesise`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify({ cardIds: selectedCardIds }),
      });
      if (!response.ok) throw new Error(`Failed ${response.status}`);
      const payload = await response.json();
      setIdeaPicker({ open: true, loading: false, ideas: payload.ideas || [], error: '' });
    } catch {
      setIdeaPicker({ open: true, loading: false, ideas: [], error: 'Could not generate ideas' });
    }
  };

  const handlePickIdea = async (idea) => {
    const sourceCards = cards.filter(card => selectedCardIds.includes(card.id));
    if (sourceCards.length === 0) return;
    const average = (axis) => Math.round(
      sourceCards.reduce((sum, c) => sum + (c.position || DEFAULT_POSITION)[axis], 0) / sourceCards.length,
    );
    const position = { x: average('x') + 200, y: average('y') };
    const pooledTags = [...new Set(sourceCards.flatMap(c => (Array.isArray(c.summary?.deepTags) ? c.summary.deepTags : [])))].slice(0, 10);

    await onCreateIdeaCard?.({
      type: 'idea',
      title: idea.title,
      format: idea.format,
      angle: idea.angle,
      outline: idea.outline,
      source: 'ai-generated',
      tags: pooledTags,
      position,
      ...position,
    });
    setIdeaPicker(NO_IDEAS);
    setNodes(current => current.map(n => (n.selected ? { ...n, selected: false } : n)));
  };

  return (
    <div
      ref={containerRef}
      className={`canvas-container ${gliding ? 'canvas-gliding' : ''} ${lassoMode ? 'canvas-lasso' : ''}`}
    >
      <ReactFlow
        nodes={displayNodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onNodeDragStart={handleDragStart}
        onNodeDrag={handleDrag}
        onNodeDragStop={handleDragStop}
        onSelectionDragStart={handleSelectionDragStart}
        onSelectionDrag={handleSelectionDrag}
        onSelectionDragStop={handleSelectionDragStop}
        onNodeClick={handleNodeClick}
        onNodeMouseEnter={(_e, node) => { if (graphMode && !draggingRef.current) setHoveredId(node.id); }}
        onNodeMouseLeave={() => { if (!draggingRef.current) setHoveredId(null); }}
        minZoom={MIN_ZOOM}
        maxZoom={MAX_ZOOM}
        panOnScroll
        panOnDrag={lassoMode ? [1, 2] : true}
        selectionOnDrag={lassoMode}
        selectionMode={SelectionMode.Partial}
        selectNodesOnDrag={false}
        zoomOnDoubleClick={false}
        nodeDragThreshold={4}
        nodesConnectable={false}
        edgesFocusable={false}
        // Cards are only deleted with their own button, and arrow keys would
        // move a card without saving it
        deleteKeyCode={null}
        disableKeyboardA11y
        attributionPosition="bottom-left"
      >
        <NodeToolbar nodeId={selectedCardIds} isVisible={showCombine} position={Position.Top} offset={12}>
          <div className="lasso-action-pill">
            <button type="button" onClick={handleCombineWithAI}>Combine with AI</button>
          </div>
        </NodeToolbar>
      </ReactFlow>

      {cards.length === 0 && (
        <div className="canvas-empty">
          <Layout className="canvas-empty-icon" />
          <div className="canvas-empty-text">
            {activeCollectionId ? 'This collection is empty' : 'Your canvas is empty'}
          </div>
          <div className="canvas-empty-hint">
            {activeCollectionId ? 'Save a link while viewing this collection to add cards here' : 'Paste a link in the sidebar to get started'}
          </div>
        </div>
      )}

      <CanvasControls
        graphMode={graphMode}
        onToggleGraph={onToggleGraph}
        lassoMode={lassoMode}
        onToggleLasso={() => setLassoMode(on => !on)}
      />

      {ideaPicker.open && (
        <div className="idea-picker-backdrop" onClick={() => setIdeaPicker(NO_IDEAS)}>
          <div className="idea-picker" onClick={e => e.stopPropagation()}>
            <h3>Pick an AI idea</h3>
            {ideaPicker.loading && <p>Generating ideas...</p>}
            {ideaPicker.error && <p>{ideaPicker.error}</p>}
            <div className="idea-picker-grid">
              {ideaPicker.ideas.map((idea, idx) => (
                <button type="button" key={`${idea.title}-${idx}`} className="idea-picker-item" onClick={() => handlePickIdea(idea)}>
                  <div className="idea-picker-item-title">{idea.title}</div>
                  <span className="idea-picker-item-format">{idea.format}</span>
                  <p>{idea.angle}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Canvas(props) {
  return (
    <ReactFlowProvider>
      <CanvasInner {...props} />
    </ReactFlowProvider>
  );
}
