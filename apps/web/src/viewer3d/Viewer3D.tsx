import { OrbitControls } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plane, Vector3 } from 'three';
import { useShallow } from 'zustand/react/shallow';
import { selectActiveStorey, useProjectStore } from '../state/projectStore';
import { BuildingModel } from './BuildingModel';
import { CameraFit } from './CameraFit';
import { SceneProbe } from './SceneProbe';
import { setClipping } from './materials';
import { View3DControls } from './View3DControls';
import { OverlayControl } from '../overlay/OverlayControl';
import { PlanViewBadge } from '../app/PlanViewBadge';
import { SelectionChip } from '../app/SelectionChip';

/** Height of the horizontal section cut above the active storey's floor (typical plan cut). */
const SECTION_HEIGHT_M = 1.3;

/** Applies the horizontal section through the active storey (y-up world: keep y ≤ cut). */
function SectionClipping() {
  const { scope, storey } = useProjectStore(
    useShallow((s) => ({ scope: s.view3dScope, storey: selectActiveStorey(s) })),
  );
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const cut = storey ? storey.elevation_m + SECTION_HEIGHT_M : 0;
    setClipping(scope === 'section' ? [new Plane(new Vector3(0, -1, 0), cut)] : []);
    invalidate();
  }, [scope, storey, invalidate]);
  return null;
}

/** 3D view of the building. Renders on demand (no continuous loop) to stay light on integrated GPUs. */
export function Viewer3D() {
  const { t } = useTranslation();
  const [fitRequest, setFitRequest] = useState(0);
  return (
    <div
      className="relative h-full w-full bg-gradient-to-b from-sky-100 to-slate-100"
      data-testid="viewer3d"
    >
      <Canvas
        frameloop="demand"
        camera={{ position: [-8, 14, 22], fov: 45, near: 0.1, far: 500 }}
        gl={{ localClippingEnabled: true, antialias: true }}
        dpr={[1, 2]}
      >
        <hemisphereLight args={['#ffffff', '#8d8270', 1.4]} />
        <directionalLight position={[15, 25, 10]} intensity={1.6} />
        <gridHelper args={[100, 100, '#94a3b8', '#cbd5e1']} position={[0, -0.21, 0]} />
        <BuildingModel />
        <SectionClipping />
        <OrbitControls makeDefault maxPolarAngle={Math.PI / 2 - 0.02} />
        <CameraFit fitRequest={fitRequest} />
        <SceneProbe />
      </Canvas>
      <View3DControls />
      <OverlayControl position="bottom-2 left-2" />
      <PlanViewBadge position="top-14 left-2" />
      <SelectionChipIn3D />
      <button
        type="button"
        onClick={() => setFitRequest((n) => n + 1)}
        className="absolute right-2 bottom-2 rounded border border-slate-300 bg-white px-2 py-1 text-xs hover:bg-slate-50"
      >
        {t('view3d.fit')}
      </button>
    </div>
  );
}

/** In split view the plan already shows the chip; only the 3D-only view needs its own. */
function SelectionChipIn3D() {
  const only3d = useProjectStore((s) => s.viewMode === '3d');
  return only3d ? <SelectionChip position="top-2 left-1/2 -translate-x-1/2" /> : null;
}
