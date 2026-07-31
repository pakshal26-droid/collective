import { useRef, useCallback, useEffect, useState, useMemo } from 'react';
import Card from './Card';
import { ZoomIn, ZoomOut, Maximize2, Layout, LassoSelect, GitFork } from 'lucide-react';
import { forceSimulation, forceLink, forceManyBody, forceCenter, forceCollide } from 'd3-force';

function normalizeRect(rect) {
  const x = Math.min(rect.x1, rect.x2);
  const y = Math.min(rect.y1, rect.y2);
  const width = Math.abs(rect.x2 - rect.x1);
  const height = Math.abs(rect.y2 - rect.y1);
  return { x, y, width, height };
}

function intersects(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export default function Canvas({ cards, searchQuery, onPositionChange, onTagUpdate, onDelete, onCardClick, onCreateIdeaCard, graphMode, connections, onToggleGraph, authToken, activeCollectionId }) {
  const panRef = useRef({ x: 0, y: 0 });
  const zoomRef = useRef(1);
  const isPanningRef = useRef(false);
  const isLassoingRef = useRef(false);
  const panStartRef = useRef({ x: 0, y: 0 });
  const panOffsetRef = useRef({ x: 0, y: 0 });
  const containerRef = useRef(null);
  const innerRef = useRef(null);
  const cardsRef = useRef(cards);
  const connectionsRef = useRef(connections);
  const simulationRef = useRef(null);
  const hasZoomedRef = useRef(false);
  const [graphPositions, setGraphPositions] = useState({});
  const [zoomDisplay, setZoomDisplay] = useState(100);
  const [mode, setMode] = useState('normal');
  const [selectedCardIds, setSelectedCardIds] = useState([]);
  const [lassoRect, setLassoRect] = useState(null);
  const [lassoActionPos, setLassoActionPos] = useState(null);
  const [ideaPicker, setIdeaPicker] = useState({ open: false, loading: false, ideas: [], error: '' });

  // Keep refs in sync so the graph effect can read latest values without
  // them being part of its dependency array
  useEffect(() => { cardsRef.current = cards; }, [cards]);
  useEffect(() => { connectionsRef.current = connections; }, [connections]);

  const applyTransform = useCallback(() => {
    if (innerRef.current) {
      const { x, y } = panRef.current;
      const z = zoomRef.current;
      innerRef.current.style.transform = `translate(${x}px, ${y}px) scale(${z})`;
    }
  }, []);

  const toCanvasCoords = useCallback((clientX, clientY) => {
    const container = containerRef.current;
    if (!container) return { x: 0, y: 0 };
    const rect = container.getBoundingClientRect();
    return {
      x: (clientX - rect.left - panRef.current.x) / zoomRef.current,
      y: (clientY - rect.top - panRef.current.y) / zoomRef.current,
    };
  }, []);

  const getCardBox = useCallback((card) => {
    const el = innerRef.current?.querySelector(`[data-card-id="${card.id}"]`);
    if (el) {
      return { x: el.offsetLeft, y: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight };
    }
    return { x: card.position.x, y: card.position.y, width: 340, height: 180 };
  }, []);

  const clearLassoSelection = useCallback(() => {
    setSelectedCardIds([]);
    setLassoActionPos(null);
  }, []);

  const fadedMap = useMemo(() => {
    if (!searchQuery) return {};
    const q = searchQuery.toLowerCase();
    const map = {};
    cards.forEach(c => {
      const matches =
        c.title?.toLowerCase().includes(q) ||
        c.description?.toLowerCase().includes(q) ||
        (typeof c.summary === 'string'
          ? c.summary.toLowerCase().includes(q)
          : c.summary?.summary?.toLowerCase?.().includes(q) === true) ||
        c.platform?.toLowerCase().includes(q) ||
        c.tags?.some(t => t.toLowerCase().includes(q));
      if (!matches) map[c.id] = true;
    });
    return map;
  }, [cards, searchQuery]);

  // --- Graph layout effect (d3-force) ---
  // Runs a LIVE simulation with animated ticks instead of a synchronous snap.
  // Positions are stored in LOCAL state only — never written to Supabase.
  useEffect(() => {
    if (!graphMode) {
      // Stop any running simulation
      if (simulationRef.current) {
        simulationRef.current.stop();
        simulationRef.current = null;
      }
      hasZoomedRef.current = false;
      setGraphPositions({});
      return;
    }

    const currentCards = cardsRef.current;
    const currentConnections = connectionsRef.current;

    if (currentCards.length === 0) return;

    const nodes = currentCards.map(c => ({
      id: c.id,
      x: c.position?.x ?? 200,
      y: c.position?.y ?? 200,
    }));

    const nodeIds = new Set(nodes.map(n => n.id));

    const edges = (currentConnections || [])
      .filter(conn =>
        nodeIds.has(conn.source_card_id) &&
        nodeIds.has(conn.target_card_id)
      )
      .map(conn => ({
        source: conn.source_card_id,
        target: conn.target_card_id,
        similarity: conn.similarity ?? 0.5,
      }));

    const simulation = forceSimulation(nodes)
      .force('link', forceLink(edges)
        .id(d => d.id)
        .strength(d => d.similarity * 0.3)
        .distance(800)
      )
      .force('charge', forceManyBody().strength(-1200))
      .force('center', forceCenter(0, 0))
      .force('collision', forceCollide(180));

    simulationRef.current = simulation;

    simulation.on('tick', () => {
      const newPositions = {};
      nodes.forEach(node => {
        newPositions[node.id] = { x: node.x, y: node.y };
      });
      setGraphPositions({ ...newPositions });

      // Auto zoom-to-fit once on first meaningful tick
      if (!hasZoomedRef.current && Object.keys(newPositions).length > 0) {
        hasZoomedRef.current = true;
        const xs = nodes.map(n => n.x);
        const ys = nodes.map(n => n.y);
        const centerX = (Math.min(...xs) + Math.max(...xs)) / 2;
        const centerY = (Math.min(...ys) + Math.max(...ys)) / 2;
        const container = containerRef.current;
        if (container) {
          const rect = container.getBoundingClientRect();
          panRef.current = {
            x: rect.width / 2 - centerX * zoomRef.current,
            y: rect.height / 2 - centerY * zoomRef.current,
          };
          applyTransform();
        }
      }
    });

    simulation.on('end', () => {
      simulation.stop();
    });

    // Cleanup: stop simulation when effect re-runs or component unmounts
    return () => {
      simulation.stop();
      simulationRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graphMode]);

  const handleMouseDown = useCallback((e) => {
    if (e.target.closest('.card')) return;
    if (e.target.closest('.lasso-action-pill, .idea-picker')) return;

    if (selectedCardIds.length > 0) clearLassoSelection();

    if (mode === 'lasso') {
      const point = toCanvasCoords(e.clientX, e.clientY);
      isLassoingRef.current = true;
      setLassoRect({ x1: point.x, y1: point.y, x2: point.x, y2: point.y });
      return;
    }

    if (mode !== 'normal') return;
    isPanningRef.current = true;
    panStartRef.current = { x: e.clientX, y: e.clientY };
    panOffsetRef.current = { ...panRef.current };
  }, [mode, selectedCardIds.length, clearLassoSelection, toCanvasCoords]);

  const handleMouseMove = useCallback((e) => {
    if (isLassoingRef.current) {
      const point = toCanvasCoords(e.clientX, e.clientY);
      setLassoRect(prev => (prev ? { ...prev, x2: point.x, y2: point.y } : prev));
      return;
    }
    if (!isPanningRef.current) return;
    panRef.current = {
      x: panOffsetRef.current.x + (e.clientX - panStartRef.current.x),
      y: panOffsetRef.current.y + (e.clientY - panStartRef.current.y),
    };
    applyTransform();
  }, [applyTransform, toCanvasCoords]);

  const handleMouseUp = useCallback(() => {
    if (isLassoingRef.current && lassoRect) {
      isLassoingRef.current = false;
      const normalized = normalizeRect(lassoRect);
      const selected = cards.filter(card => intersects(normalized, getCardBox(card))).map(card => card.id);
      setSelectedCardIds(selected);
      if (selected.length > 0) {
        setLassoActionPos({ x: normalized.x + normalized.width / 2, y: Math.max(normalized.y - 12, 20) });
      } else {
        setLassoActionPos(null);
      }
    }
    setLassoRect(null);
    isPanningRef.current = false;
  }, [cards, getCardBox, lassoRect]);

  const handleWheel = useCallback((e) => {
    e.preventDefault();
    const sensitivity = 0.0015;
    const delta = -e.deltaY * sensitivity;
    zoomRef.current = Math.min(2, Math.max(0.25, zoomRef.current + delta));
    applyTransform();
    setZoomDisplay(Math.round(zoomRef.current * 100));
  }, [applyTransform]);

  useEffect(() => {
    const container = containerRef.current;
    if (container) {
      container.addEventListener('wheel', handleWheel, { passive: false });
      return () => container.removeEventListener('wheel', handleWheel);
    }
    return undefined;
  }, [handleWheel]);

  const zoomIn = () => {
    zoomRef.current = Math.min(2, zoomRef.current + 0.15);
    applyTransform();
    setZoomDisplay(Math.round(zoomRef.current * 100));
  };
  const zoomOut = () => {
    zoomRef.current = Math.max(0.25, zoomRef.current - 0.15);
    applyTransform();
    setZoomDisplay(Math.round(zoomRef.current * 100));
  };
  const resetView = () => {
    zoomRef.current = 1;
    panRef.current = { x: 0, y: 0 };
    applyTransform();
    setZoomDisplay(100);
  };

  const handleModeToggle = (nextMode) => {
    setMode(prev => (prev === nextMode ? 'normal' : nextMode));
  };

  const handleCardActionClick = useCallback((card) => {
    if (mode === 'normal') onCardClick?.(card);
  }, [mode, onCardClick]);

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
    const avgX = Math.round(sourceCards.reduce((acc, c) => acc + c.position.x, 0) / sourceCards.length);
    const avgY = Math.round(sourceCards.reduce((acc, c) => acc + c.position.y, 0) / sourceCards.length);
    const pooledTags = [...new Set(sourceCards.flatMap(c => (Array.isArray(c.summary?.deepTags) ? c.summary.deepTags : [])))].slice(0, 10);

    await onCreateIdeaCard?.({
      type: 'idea',
      title: idea.title,
      format: idea.format,
      angle: idea.angle,
      outline: idea.outline,
      source: 'ai-generated',
      tags: pooledTags,
      position: { x: avgX + 200, y: avgY },
      x: avgX + 200,
      y: avgY,
    });
    setIdeaPicker({ open: false, loading: false, ideas: [], error: '' });
    clearLassoSelection();
  };

  return (
    <div
      ref={containerRef}
      className="canvas-container"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <div ref={innerRef} className="canvas-inner">
        {/* SVG connection lines — above background, below cards */}
        {graphMode && Object.keys(graphPositions).length > 0 && connections?.length > 0 && (
          <svg
            width="8000"
            height="8000"
            style={{
              position: 'absolute',
              top: -4000,
              left: -4000,
              pointerEvents: 'none',
              zIndex: 0,
            }}
          >
            {connections.map(conn => {
              const source = graphPositions[conn.source_card_id];
              const target = graphPositions[conn.target_card_id];
              if (!source || !target) return null;
              // Skip if either card is faded by search
              if (fadedMap[conn.source_card_id] || fadedMap[conn.target_card_id]) return null;
              const x1 = source.x + 100 + 4000;
              const y1 = source.y + 80 + 4000;
              const x2 = target.x + 100 + 4000;
              const y2 = target.y + 80 + 4000;
              const cpx = (x1 + x2) / 2;
              const cpy = (y1 + y2) / 2 - 60;
              const opacity = conn.similarity ?? 0.5;
              return (
                <path
                  key={`${conn.source_card_id}-${conn.target_card_id}`}
                  d={`M ${x1} ${y1} Q ${cpx} ${cpy} ${x2} ${y2}`}
                  stroke="#3c3c3cff"
                  strokeWidth="1.5"
                  strokeDasharray="5 4"
                  opacity={opacity}
                  fill="none"
                />
              );
            })}
          </svg>
        )}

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

        {cards.map(card => {
          const isIdeaCard = card.type === 'idea';

          // In graph mode, visually override position from local graphPositions state.
          // Idea cards that have been manually dragged won't have a graphPositions entry
          // (cleared on drag-end below), so they fall back to card.position.
          const displayPosition = graphMode && graphPositions[card.id]
            ? graphPositions[card.id]
            : card.position;

          // In graph mode, idea/note cards stay draggable; all other cards are locked.
          const isDragDisabled = mode !== 'normal' || (graphMode && !isIdeaCard);

          // When an idea card is dragged in graph mode, clear its graphPositions entry
          // so it sticks at the dropped position rather than snapping back to the d3 layout.
          const handlePositionChange = (graphMode && isIdeaCard)
            ? (id, pos) => {
              onPositionChange(id, pos);
              setGraphPositions(prev => {
                const next = { ...prev };
                delete next[id];
                return next;
              });
            }
            : onPositionChange;

          return (
            <Card
              key={card.id}
              card={card}
              overridePosition={displayPosition}
              onPositionChange={handlePositionChange}
              onTagUpdate={onTagUpdate}
              onDelete={onDelete}
              onCardClick={handleCardActionClick}
              isFaded={!!fadedMap[card.id]}
              isSelected={selectedCardIds.includes(card.id)}
              dragDisabled={isDragDisabled}
              interactionMode={mode}
              canvasZoom={zoomRef}
            />
          );
        })}

        {lassoRect && (() => {
          const normalized = normalizeRect(lassoRect);
          return <div className="lasso-rect" style={{ left: normalized.x, top: normalized.y, width: normalized.width, height: normalized.height }} />;
        })()}

        {lassoActionPos && selectedCardIds.length > 0 && (
          <div className="lasso-action-pill" style={{ left: lassoActionPos.x, top: lassoActionPos.y }}>
            <button type="button" onClick={handleCombineWithAI}>Combine with AI</button>
          </div>
        )}
      </div>

      <div className="zoom-controls">
        <button
          className={`zoom-btn ${graphMode ? 'graph-active' : ''}`}
          onClick={onToggleGraph}
          title="Knowledge graph"
        >
          <GitFork size={14} />
        </button>
        <button className={`zoom-btn ${mode === 'lasso' ? 'mode-active' : ''}`} onClick={() => handleModeToggle('lasso')} title="Lasso mode">
          <LassoSelect size={14} />
        </button>
        <button className="zoom-btn" onClick={zoomOut} title="Zoom out">
          <ZoomOut size={16} />
        </button>
        <span className="zoom-level">{zoomDisplay}%</span>
        <button className="zoom-btn" onClick={zoomIn} title="Zoom in">
          <ZoomIn size={16} />
        </button>
        <button className="zoom-btn" onClick={resetView} title="Reset view">
          <Maximize2 size={14} />
        </button>
      </div>

      {ideaPicker.open && (
        <div className="idea-picker-backdrop" onClick={() => setIdeaPicker({ open: false, loading: false, ideas: [], error: '' })}>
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
