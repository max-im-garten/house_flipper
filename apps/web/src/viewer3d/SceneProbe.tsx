import { useFrame } from '@react-three/fiber';
import { PROBE_NAMES } from './probeNames';

/**
 * Writes the number of wall and window/door meshes in the rendered scene to the canvas element
 * (`data-walls`, `data-panes`), so E2E tests can check what 3D actually shows.
 */
export function SceneProbe() {
  useFrame(({ scene, gl }) => {
    let walls = 0;
    let panes = 0;
    scene.traverseVisible((o) => {
      if (o.name === PROBE_NAMES.wall) walls++;
      else if (o.name === PROBE_NAMES.pane) panes++;
    });
    gl.domElement.dataset['walls'] = String(walls);
    gl.domElement.dataset['panes'] = String(panes);
  });
  return null;
}
