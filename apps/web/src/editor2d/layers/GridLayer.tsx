import { toScreen, toWorld, type Viewport } from '../viewport';

interface Props {
  readonly viewport: Viewport;
  readonly width: number;
  readonly height: number;
}

/** 1 m grid (0.5 m when zoomed in, 5 m when zoomed out); the axes through the origin are darker. */
export function GridLayer({ viewport, width, height }: Props) {
  const s = viewport.scale_px_m;
  const step = s > 120 ? 0.5 : s < 15 ? 5 : 1;
  const topLeft = toWorld(viewport, { x: 0, y: 0 });
  const bottomRight = toWorld(viewport, { x: width, y: height });
  const lines: React.ReactElement[] = [];
  for (let x = Math.ceil(topLeft.x / step) * step; x <= bottomRight.x; x += step) {
    const sx = toScreen(viewport, { x, y: 0 }).x;
    lines.push(<line key={`x${x}`} x1={sx} x2={sx} y1={0} y2={height} className={cls(x)} />);
  }
  for (let y = Math.ceil(bottomRight.y / step) * step; y <= topLeft.y; y += step) {
    const sy = toScreen(viewport, { x: 0, y }).y;
    lines.push(<line key={`y${y}`} x1={0} x2={width} y1={sy} y2={sy} className={cls(y)} />);
  }
  return <g>{lines}</g>;
}

const cls = (v: number) => (Math.abs(v) < 1e-9 ? 'stroke-slate-400' : 'stroke-slate-200');
