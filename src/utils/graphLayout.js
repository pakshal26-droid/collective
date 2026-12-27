import {
  forceSimulation,
  forceLink,
  forceManyBody,
  forceCollide,
  forceX,
  forceY,
} from 'd3-force';

const SETTLE_TICKS = 300;

/** Collapse A→B / B→A duplicates and drop links to cards that aren't shown. */
export function getVisibleLinks(connections, ids) {
  const links = new Map();
  (Array.isArray(connections) ? connections : []).forEach(conn => {
    const a = conn.source_card_id;
    const b = conn.target_card_id;
    if (a === b || !ids.has(a) || !ids.has(b)) return;
    const key = [a, b].sort().join('~');
    const similarity = conn.similarity ?? 0.5;
    const existing = links.get(key);
    if (!existing || existing.similarity < similarity) {
      links.set(key, { id: key, source: a, target: b, similarity });
    }
  });
  return [...links.values()];
}

/**
 * Build a settled force layout. The simulation is returned stopped, so opening
 * the graph costs no per-frame work; it is only reheated while a node is dragged.
 * `seeds` maps card id → starting point.
 */
export function createGraphLayout(ids, links, seeds) {
  const nodes = ids.map(id => ({ id, ...(seeds.get(id) || {}) }));

  const simulation = forceSimulation(nodes)
    .force('link', forceLink(links.map(l => ({ ...l })))
      .id(d => d.id)
      .distance(d => 210 - d.similarity * 80)
      .strength(d => 0.25 + d.similarity * 0.35))
    .force('charge', forceManyBody().strength(-520).distanceMax(700))
    // Gentle gravity keeps unconnected cards near the web
    .force('x', forceX(0).strength(0.06))
    .force('y', forceY(0).strength(0.08))
    .force('collide', forceCollide(92).strength(1))
    .velocityDecay(0.45)
    .stop();

  simulation.tick(SETTLE_TICKS);

  return { simulation, nodesById: new Map(nodes.map(n => [n.id, n])) };
}

/**
 * Let only the dragged nodes and those within `hops` links of them move.
 * Everything else is pinned, so the rest of the web stays calm and costs nothing.
 */
export function freeNeighbourhood(nodesById, links, draggedIds, hops = 2) {
  const free = new Set(draggedIds);
  for (let hop = 0; hop < hops; hop += 1) {
    const reached = [];
    links.forEach(({ source, target }) => {
      if (free.has(source)) reached.push(target);
      if (free.has(target)) reached.push(source);
    });
    reached.forEach(id => free.add(id));
  }
  nodesById.forEach(node => {
    node.fx = free.has(node.id) ? null : node.x;
    node.fy = free.has(node.id) ? null : node.y;
  });
}
