import { describe, it, expect } from 'vitest';
import { traceBranches, traceNodes } from '@/data/platform/trace';
import { GEOMETRY, ancestors, depthOf, descendants, layoutGraph, stateOf } from './skillGraph';

const order = traceBranches.map((b) => b.id);

describe('skill graph layout', () => {
  const layout = layoutGraph(traceNodes, order, new Set(['html']));

  it('places every node, one row per tier, top to bottom', () => {
    expect(layout.nodes.size).toBe(traceNodes.length);
    const html = layout.nodes.get('html')!;
    const css = layout.nodes.get('css')!;
    const auth = layout.nodes.get('auth-flow')!;
    expect(css.y - html.y).toBe(GEOMETRY.rowH);
    expect(auth.y).toBeGreaterThan(css.y);
  });

  it('puts two same-tier nodes in a lane side by side without overlap', () => {
    const css = layout.nodes.get('css')!;
    const js = layout.nodes.get('js')!;
    expect(css.y).toBe(js.y);
    expect(Math.abs(css.x - js.x)).toBeGreaterThanOrEqual(GEOMETRY.nodeW);
  });

  it('fits the page width the zone gives it', () => {
    expect(layout.width).toBeLessThanOrEqual(900);
  });

  it('keeps lanes from overlapping and sizes the canvas to fit', () => {
    for (let i = 1; i < layout.lanes.length; i++) {
      const prev = layout.lanes[i - 1];
      expect(layout.lanes[i].left).toBeGreaterThanOrEqual(prev.left + prev.width);
    }
    for (const p of layout.nodes.values()) {
      expect(p.x + GEOMETRY.nodeW).toBeLessThanOrEqual(layout.width);
      expect(p.y + GEOMETRY.nodeH).toBeLessThanOrEqual(layout.height);
    }
  });

  it('draws one edge per dependency, including across branches', () => {
    const depCount = traceNodes.reduce((s, n) => s + n.deps.length, 0);
    expect(layout.edges).toHaveLength(depCount);
    expect(layout.edges.some((e) => e.from === 'css' && e.to === 'react-basics')).toBe(true);
  });

  it('marks edges into open nodes as ready, the rest as locked', () => {
    const ready = layout.edges.filter((e) => e.kind === 'ready').map((e) => e.to);
    expect(new Set(ready)).toEqual(new Set(['css', 'js']));
    expect(layout.edges.find((e) => e.to === 'react-basics')?.kind).toBe('locked');
  });
});

describe('dependency depth', () => {
  it('always puts a node below every prerequisite, whatever its authored tier says', () => {
    const layout = layoutGraph(traceNodes, order, new Set());
    for (const n of traceNodes) {
      for (const d of n.deps) {
        expect(layout.nodes.get(n.id)!.y).toBeGreaterThan(layout.nodes.get(d)!.y);
      }
    }
  });

  it('survives a cycle in bad data instead of recursing forever', () => {
    const d = depthOf([
      { id: 'a', branchId: 'x', tier: 0, deps: ['b'] },
      { id: 'b', branchId: 'x', tier: 0, deps: ['a'] },
    ]);
    expect(d.size).toBe(2);
  });
});

describe('skill graph state and paths', () => {
  it('derives done, open and locked from completed ids', () => {
    const done = new Set(['html', 'js']);
    const node = (id: string) => traceNodes.find((n) => n.id === id)!;
    expect(stateOf(node('html'), done)).toBe('done');
    expect(stateOf(node('async'), done)).toBe('open');
    expect(stateOf(node('react-basics'), done)).toBe('locked');
  });

  it('walks the full prerequisite chain and everything a node unlocks', () => {
    expect(ancestors('app-router', traceNodes)).toEqual(
      new Set(['hooks', 'react-basics', 'js', 'css', 'html', 'async'])
    );
    expect(descendants('ts', traceNodes)).toEqual(new Set(['testing', 'auth-flow']));
  });
});
