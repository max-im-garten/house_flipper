import { syncWallLayout } from '@hf/geometry';
import {
  addRoomEmitter,
  addRoomMeta,
  addWall,
  addStoreyOnTop,
  copyExteriorWalls,
  createProject,
  DEFAULT_ROOF,
  DEFAULT_WALL_THICKNESS_M,
  setRoof,
  updateEnergySettings,
  updateStorey,
  type OpeningKind,
  type Project,
  type RoomUse,
  type Storey,
  type Vec2,
  type WallKind,
} from '@hf/model';
import { withDemoConstructions, withDemoWindows } from './demoConstructions';
import { demoEmitters } from './demoEmitters';
import { placeOpeningAt, type OpeningSize } from './placeOpeningAt';

/** Translates an i18n key; injected so the builder stays free of the i18n setup. */
export type Translate = (key: string) => string;

interface WallSpec {
  readonly from: Vec2;
  readonly to: Vec2;
  readonly kind: WallKind;
}

interface RoomSpec {
  readonly at: Vec2;
  readonly nameKey: string;
  readonly use: RoomUse;
}

interface OpeningSpec {
  readonly at: Vec2;
  readonly kind: OpeningKind;
  readonly size?: OpeningSize;
}

interface StoreyPlan {
  readonly walls: readonly WallSpec[];
  readonly rooms: readonly RoomSpec[];
  readonly openings: readonly OpeningSpec[];
}

const p = (x: number, y: number): Vec2 => ({ x, y });
const ext = (from: Vec2, to: Vec2): WallSpec => ({ from, to, kind: 'exterior' });
const int = (from: Vec2, to: Vec2): WallSpec => ({ from, to, kind: 'interior' });

/** Ground floor, 10 × 8 m: living/dining east, kitchen south-west, hall and WC north-west. */
const GROUND_FLOOR: StoreyPlan = {
  walls: [
    ext(p(0, 0), p(10, 0)),
    ext(p(10, 0), p(10, 8)),
    ext(p(10, 8), p(0, 8)),
    ext(p(0, 8), p(0, 0)),
    int(p(4.5, 0), p(4.5, 8)),
    int(p(0, 4), p(4.5, 4)),
    int(p(2, 4), p(2, 8)),
  ],
  rooms: [
    { at: p(7.25, 4), nameKey: 'demo.room.living', use: 'living' },
    { at: p(2.25, 2), nameKey: 'demo.room.kitchen', use: 'kitchen' },
    { at: p(3.25, 6), nameKey: 'demo.room.hall', use: 'hallway' },
    { at: p(1, 6), nameKey: 'demo.room.wc', use: 'bathroom' },
  ],
  openings: [
    { at: p(2.25, 0), kind: 'window' },
    { at: p(0, 2), kind: 'window' },
    { at: p(5.75, 0), kind: 'window' },
    { at: p(8, 0), kind: 'door', size: { width_m: 1.76, height_m: 2.135, sill_m: 0 } },
    { at: p(10, 2.5), kind: 'window' },
    { at: p(10, 5.5), kind: 'window' },
    { at: p(7.25, 8), kind: 'window' },
    { at: p(3.25, 8), kind: 'door', size: { width_m: 1.01, height_m: 2.135, sill_m: 0 } },
    { at: p(1, 8), kind: 'window', size: { width_m: 0.635, height_m: 0.76, sill_m: 1.4 } },
    { at: p(2, 5), kind: 'door' },
    { at: p(3.25, 4), kind: 'door' },
    { at: p(4.5, 5), kind: 'door' },
    { at: p(4.5, 2.5), kind: 'door' },
  ],
};

/** Converted attic under a 40° gable roof: bedroom west, child's room and bathroom east. */
const ATTIC: StoreyPlan = {
  walls: [int(p(5, 0), p(5, 8)), int(p(5, 4), p(10, 4))],
  rooms: [
    { at: p(2.5, 4), nameKey: 'demo.room.bedroom', use: 'bedroom' },
    { at: p(7.5, 2), nameKey: 'demo.room.child', use: 'bedroom' },
    { at: p(7.5, 6), nameKey: 'demo.room.bath', use: 'bathroom' },
  ],
  openings: [
    { at: p(0, 4), kind: 'window', size: { width_m: 1.26, height_m: 1.385, sill_m: 0.9 } },
    { at: p(10, 2), kind: 'window' },
    { at: p(10, 6), kind: 'window', size: { width_m: 0.76, height_m: 1.01, sill_m: 1.2 } },
    { at: p(5, 2), kind: 'door' },
    { at: p(5, 6), kind: 'door' },
  ],
};

const ATTIC_ROOF = { ...DEFAULT_ROOF, type: 'gable', pitch_deg: 40, eavesHeight_m: 1 } as const;

function buildStorey(storey: Storey, plan: StoreyPlan, t: Translate): Storey {
  let s = storey;
  for (const w of plan.walls) {
    s = addWall(s, w.from, w.to, {
      kind: w.kind,
      thickness_m: DEFAULT_WALL_THICKNESS_M[w.kind],
    }).storey;
  }
  for (const r of plan.rooms) {
    const meta = addRoomMeta(s, r.at, t(r.nameKey), r.use);
    s = demoEmitters(r.nameKey, t).reduce(
      (acc, e) => addRoomEmitter(acc, meta.id, e).storey,
      meta.storey,
    );
  }
  for (const o of plan.openings) s = placeOpeningAt(s, o.at, o.kind, o.size);
  return withDemoWindows(s);
}

/** A typical German detached house: ground floor plus converted attic with a gable roof. */
/** Potsdam (the GEG reference climate), built in the 1990s. */
const DEMO_SITE = { postcode: '14467', constructionYear: 1995 } as const;

export function buildDemoHouse(t: Translate): Project {
  const base = createProject(t('demo.projectName'), t('defaults.groundFloor'));
  const ground = base.storeys[0];
  if (!ground) throw new Error('createProject returned no storey');
  const groundBuilt = buildStorey(ground, GROUND_FLOOR, t);
  const withGround = updateStorey(base, ground.id, () => groundBuilt);
  const added = addStoreyOnTop(withGround, t('demo.attic'));
  const house = updateStorey(added.project, added.storeyId, (attic) =>
    setRoof(buildStorey(copyExteriorWalls(groundBuilt, attic), ATTIC, t), ATTIC_ROOF),
  );
  const built = withDemoConstructions(house, (kind) => t(`elementKind.${kind}`));
  return syncWallLayout(updateEnergySettings(built, DEMO_SITE));
}
