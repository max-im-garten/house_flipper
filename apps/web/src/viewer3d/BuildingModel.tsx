import type { MeshData } from '@hf/geometry';
import type { Material } from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useProjectStore, type Selection } from '../state/projectStore';
import { storeyModel, type StoreyModel } from './buildingMeshes';
import type { Storey, WallId } from '@hf/model';
import { colourMaterial, MATERIALS } from './materials';
import { useHighlight } from '../state/useHighlight';
import { useDisplayedProject } from '../state/displayedProject';
import { useUiStore } from '../state/uiStore';
import { NEUTRAL } from '../overlay/metricScales';
import { useOverlay } from '../overlay/useOverlay';
import { PROBE_NAMES } from './probeNames';
import { useMeshGeometry } from './MeshDataGeometry';

function Part(props: {
  mesh: MeshData;
  material: Material;
  name?: string;
  onClick?: (e: ThreeEvent<MouseEvent>) => void;
  /** Overlay active: element key reported on hover for the legend's value readout. */
  hoverKey?: string | undefined;
}) {
  const geometry = useMeshGeometry(props.mesh);
  const click = props.onClick ? { onClick: props.onClick } : {};
  const key = props.hoverKey;
  const hover = key
    ? {
        onPointerOver: (e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          useUiStore.getState().setHoveredElement(key);
        },
        onPointerOut: () => useUiStore.getState().setHoveredElement(null),
      }
    : {};
  return (
    <mesh
      geometry={geometry}
      material={props.material}
      name={props.name ?? ''}
      {...click}
      {...hover}
    />
  );
}

/** Material of an element: the overlay colour if the heatmap is on, else selection or its own. */
function usePaint(storeyId: string) {
  const overlay = useOverlay();
  const active = overlay.metric !== 'none';
  const paint = (element: string, base: Material, selected: boolean): Material => {
    // With the heatmap on, its colours win: the selection stays visible as an outline in 2D.
    if (!active) return selected ? MATERIALS.selected : base;
    return colourMaterial(overlay.elementColours.get(`${storeyId}:${element}`) ?? NEUTRAL);
  };
  const hoverKey = (element: string) => (active ? `${storeyId}:${element}` : undefined);
  return { paint, hoverKey };
}

interface StoreyViewProps {
  readonly storey: Storey;
  readonly isTop: boolean;
  /** False in cutaway views: hide the ceiling and roof so the rooms are visible. */
  readonly capped: boolean;
}

type Pick = Exclude<Selection, null | { kind: 'corner' } | { kind: 'room' }>;

/** Click picks one element; Shift-click adds walls/openings to the element multi-selection. */
function usePick(storey: Storey) {
  const { setActiveStorey, select, toggleElement } = useProjectStore(
    useShallow((s) => ({
      setActiveStorey: s.setActiveStorey,
      select: s.select,
      toggleElement: s.toggleElement,
    })),
  );
  return (sel: Pick) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.nativeEvent.shiftKey) {
      toggleElement(
        sel.kind === 'wall'
          ? { type: 'wall', storeyId: storey.id, wallId: sel.id }
          : { type: 'opening', storeyId: storey.id, openingId: sel.id },
      );
      return;
    }
    setActiveStorey(storey.id);
    select(sel);
  };
}

/** One storey. Its meshes are rebuilt only when the (immutable) storey object changes. */
function StoreyView({ storey, isTop, capped }: StoreyViewProps) {
  const model = useMemo(() => storeyModel(storey, isTop), [storey, isTop]);
  const highlight = useHighlight(storey.id);
  const pick = usePick(storey);
  const { paint, hoverKey } = usePaint(storey.id);
  return (
    <group>
      <Part
        mesh={model.floorSlab}
        material={paint('floor', MATERIALS.slab, highlight.floor)}
        hoverKey={hoverKey('floor')}
      />
      {capped && model.ceiling && (
        <Part
          mesh={model.ceiling}
          material={paint('ceiling', MATERIALS.slab, highlight.ceiling)}
          hoverKey={hoverKey('ceiling')}
        />
      )}
      {capped && model.roof && (
        <Part
          mesh={model.roof}
          material={paint('roof', MATERIALS.roof, highlight.roof)}
          hoverKey={hoverKey('roof')}
        />
      )}
      {model.walls.map(({ wallId, mesh }) => (
        <Part
          key={wallId}
          mesh={mesh}
          name={PROBE_NAMES.wall}
          material={paint(`wall:${wallId}`, wallMaterial(model, wallId), highlight.ids.has(wallId))}
          hoverKey={hoverKey(`wall:${wallId}`)}
          onClick={pick({ kind: 'wall', id: wallId })}
        />
      ))}
      {model.panes.map(({ openingId, kind, mesh }) => {
        const material = paint(
          `opening:${openingId}`,
          kind === 'window' ? MATERIALS.glass : MATERIALS.door,
          highlight.ids.has(openingId),
        );
        return (
          <Part
            key={openingId}
            mesh={mesh}
            name={PROBE_NAMES.pane}
            material={material}
            hoverKey={hoverKey(`opening:${openingId}`)}
            onClick={pick({ kind: 'opening', id: openingId })}
          />
        );
      })}
    </group>
  );
}

function wallMaterial(model: StoreyModel, wallId: WallId): Material {
  return model.storey.walls[wallId]?.kind === 'interior'
    ? MATERIALS.interiorWall
    : MATERIALS.exteriorWall;
}

/** All visible storeys. Plan coordinates are z up; the group rotates them into three's y-up world. */
export function BuildingModel() {
  const { activeStoreyId, scope } = useProjectStore(
    useShallow((s) => ({
      activeStoreyId: s.activeStoreyId,
      scope: s.view3dScope,
    })),
  );
  const storeys = useDisplayedProject().storeys;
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
