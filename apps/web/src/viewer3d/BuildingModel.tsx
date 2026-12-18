import type { MeshData } from '@hf/geometry';
import type { Material } from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useProjectStore, type Selection } from '../state/projectStore';
import { storeyModel, type StoreyModel } from './buildingMeshes';
import type { Storey, WallId } from '@hf/model';
import { MATERIALS } from './materials';
import { PROBE_NAMES } from './probeNames';
import { useMeshGeometry } from './MeshDataGeometry';

function Part(props: {
  mesh: MeshData;
  material: Material;
  name?: string;
  onClick?: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const geometry = useMeshGeometry(props.mesh);
  const click = props.onClick ? { onClick: props.onClick } : {};
  return <mesh geometry={geometry} material={props.material} name={props.name ?? ''} {...click} />;
}

interface StoreyViewProps {
  readonly storey: Storey;
  readonly isTop: boolean;
  /** False in cutaway views: hide the ceiling and roof so the rooms are visible. */
  readonly capped: boolean;
}

/** One storey. Its meshes are rebuilt only when the (immutable) storey object changes. */
function StoreyView({ storey, isTop, capped }: StoreyViewProps) {
  const model = useMemo(() => storeyModel(storey, isTop), [storey, isTop]);
  const { selection, setActiveStorey, select } = useProjectStore(
    useShallow((s) => ({
      selection: s.selection,
      setActiveStorey: s.setActiveStorey,
      select: s.select,
    })),
  );
  const pick = (sel: Parameters<typeof select>[0]) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    setActiveStorey(storey.id);
    select(sel);
  };
  return (
    <group>
      <Part mesh={model.floorSlab} material={MATERIALS.slab} />
      {capped && model.ceiling && <Part mesh={model.ceiling} material={MATERIALS.slab} />}
      {capped && model.roof && <Part mesh={model.roof} material={MATERIALS.roof} />}
      {model.walls.map(({ wallId, mesh }) => (
        <Part
          key={wallId}
          mesh={mesh}
          name={PROBE_NAMES.wall}
          material={wallMaterial(model, wallId, selection)}
          onClick={pick({ kind: 'wall', id: wallId })}
        />
      ))}
      {model.panes.map(({ openingId, kind, mesh }) => {
        const selected = selection?.kind === 'opening' && selection.id === openingId;
        const material = selected
          ? MATERIALS.selected
          : kind === 'window'
            ? MATERIALS.glass
            : MATERIALS.door;
        return (
          <Part
            key={openingId}
            mesh={mesh}
            name={PROBE_NAMES.pane}
            material={material}
            onClick={pick({ kind: 'opening', id: openingId })}
          />
        );
      })}
    </group>
  );
}

function wallMaterial(model: StoreyModel, wallId: WallId, selection: Selection): Material {
  if (selection?.kind === 'wall' && selection.id === wallId) return MATERIALS.selected;
  return model.storey.walls[wallId]?.kind === 'interior'
    ? MATERIALS.interiorWall
    : MATERIALS.exteriorWall;
}

/** All visible storeys. Plan coordinates are z up; the group rotates them into three's y-up world. */
export function BuildingModel() {
  const { storeys, activeStoreyId, scope } = useProjectStore(
    useShallow((s) => ({
      storeys: s.history.present.storeys,
      activeStoreyId: s.activeStoreyId,
      scope: s.view3dScope,
    })),
  );
  const activeIndex = storeys.findIndex((s) => s.id === activeStoreyId);
  const visible = scope === 'all' ? storeys : storeys.slice(0, activeIndex + 1);
  return (
    <group rotation={[-Math.PI / 2, 0, 0]}>
      {visible.map((s, i) => (
        <StoreyView
          key={s.id}
          storey={s}
          isTop={i === storeys.length - 1}
          capped={scope === 'all' || s.id !== activeStoreyId}
        />
      ))}
    </group>
  );
}
