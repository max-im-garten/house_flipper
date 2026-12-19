import type { EnergySettings, Project } from '@hf/model';
import { useProjectStore } from '../state/projectStore';

/** The project's energy settings and a command to change them (one undo step per edit). */
export function useEnergySettings(): {
  readonly energy: EnergySettings;
  readonly apply: (fn: (p: Project) => Project) => void;
} {
  const energy = useProjectStore((s) => s.history.present.energy);
  const apply = useProjectStore((s) => s.apply);
  return { energy, apply };
}
