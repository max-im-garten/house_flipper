import { addWall, DEFAULT_WALL_THICKNESS_M, distance, EPSILON_M, sub, type Vec2 } from '@hf/model';
import { IDLE_DRAWING, useProjectStore } from '../state/projectStore';
import { parseLength_m } from './lengthInput';
import type { SnapResult } from './snapping';

/**
 * Wall tool actions. Click to start, click to place each further corner; a click on an existing
 * corner or wall ends the chain. While drawing, type a length (m, or with cm/mm) + Enter to
 * place the next corner exactly, in the direction of the cursor. Esc clears the typed text,
 * then ends the chain.
 */
const store = () => useProjectStore.getState();

function placeTo(to: Vec2, endsChain: boolean): void {
  const { drawing, setDrawing, applyToStorey, wallKind } = store();
  const from = drawing.from;
  if (!from) {
    setDrawing({ from: to, typed: '' });
    return;
  }
  if (distance(from, to) > EPSILON_M) {
    const props = { kind: wallKind, thickness_m: DEFAULT_WALL_THICKNESS_M[wallKind] };
    applyToStorey((storey) => addWall(storey, from, to, props).storey);
  }
  setDrawing(endsChain ? IDLE_DRAWING : { from: to, typed: '' });
}

export function wallClick(snap: SnapResult): void {
  const drawingAlready = store().drawing.from !== null;
  placeTo(snap.point, drawingAlready && (snap.kind === 'corner' || snap.kind === 'wall'));
}

export function wallConfirmTyped(cursor: Vec2 | null): void {
  const { from, typed } = store().drawing;
  const length_m = parseLength_m(typed);
  if (!from || !cursor || length_m === undefined) return;
  const d = sub(cursor, from);
  const len = Math.hypot(d.x, d.y);
  if (len === 0) return;
  placeTo({ x: from.x + (d.x / len) * length_m, y: from.y + (d.y / len) * length_m }, false);
}

/** Handles a key typed while drawing. Returns true if it was consumed. */
export function wallType(key: string): boolean {
  const { drawing, setDrawing } = store();
  if (!drawing.from) return false;
  if (key === 'Backspace') {
    setDrawing({ ...drawing, typed: drawing.typed.slice(0, -1) });
    return true;
  }
  if (!/^[\d.,cm ]$/i.test(key)) return false;
  setDrawing({ ...drawing, typed: drawing.typed + key });
  return true;
}

/** Esc: clears typed text, else ends the chain. Returns false if there was nothing to cancel. */
export function wallCancel(): boolean {
  const { drawing, setDrawing } = store();
  if (drawing.typed) setDrawing({ ...drawing, typed: '' });
  else if (drawing.from) setDrawing(IDLE_DRAWING);
  else return false;
  return true;
}
