import { useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { PerspectiveCamera } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useProjectStore } from '../state/projectStore';
import { boundsKey, buildingBounds, framing } from './buildingBounds';

/**
 * Frames the building: on mount, when the user presses "fit" (fitRequest changes), when a whole
 * project is loaded, and when the building's extent changes, unless the user has moved the
 * camera since the last automatic fit.
 */
export function CameraFit({ fitRequest }: { readonly fitRequest: number }) {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null;
  const invalidate = useThree((s) => s.invalidate);
  const project = useProjectStore((s) => s.history.present);
  const epoch = useProjectStore((s) => s.projectEpoch);
  const userMoved = useRef(false);
  const lastRequest = useRef('');
  const key = boundsKey(buildingBounds(project));

  useEffect(() => {
    if (!controls) return;
    const onStart = () => {
      userMoved.current = true;
    };
    controls.addEventListener('start', onStart);
    return () => controls.removeEventListener('start', onStart);
  }, [controls]);

  useEffect(() => {
    const request = `${fitRequest}/${epoch}`;
    const forced = request !== lastRequest.current;
    lastRequest.current = request;
    if (!forced && userMoved.current) return;
    const bounds = buildingBounds(useProjectStore.getState().history.present);
    if (!bounds || !controls || !(camera instanceof PerspectiveCamera)) return;
    const f = framing(bounds, camera.fov, camera.aspect);
    camera.position.set(...f.position);
    controls.target.set(...f.target);
    controls.update();
    userMoved.current = false;
    invalidate();
  }, [key, fitRequest, epoch, camera, controls, invalidate]);

  return null;
}
