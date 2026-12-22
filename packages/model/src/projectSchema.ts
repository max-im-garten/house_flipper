import { z } from 'zod';
import { roomEmitter } from './emitterSchema';
import { energySchema } from './energySchema';
import { measure } from './measureSchema';
import { PROJECT_SCHEMA_VERSION, type Project } from './types';

const finite = z.number().finite();
const positive = finite.positive();
const point = { x: finite, y: finite };

const roomUse = z.enum([
  'living',
  'bedroom',
  'kitchen',
  'bathroom',
  'hallway',
  'office',
  'storage',
  'technical',
  'other',
]);

const corner = z.object({ id: z.string().min(1), ...point });

const wall = z.object({
  id: z.string().min(1),
  startId: z.string().min(1),
  endId: z.string().min(1),
  thickness_m: positive,
  kind: z.enum(['exterior', 'interior']),
  constructionId: z.string().min(1).optional(),
  left_m: finite.min(0).optional(),
  flipSides: z.boolean().optional(),
});

const room = z.object({
  id: z.string().min(1),
  anchor: z.object(point),
  name: z.string(),
  use: roomUse,
  targetTemp_C: finite.min(-10).max(40).optional(),
  emitters: z.array(roomEmitter).optional(),
});

const opening = z.object({
  id: z.string().min(1),
  wallId: z.string().min(1),
  kind: z.enum(['window', 'door']),
  center_m: finite.nonnegative(),
  width_m: positive,
  height_m: positive,
  sill_m: finite.nonnegative(),
  windowId: z.string().min(1).optional(),
  U_W_m2K: positive.optional(),
  hingeAtEnd: z.boolean().optional(),
  swingRight: z.boolean().optional(),
});

const roof = z.object({
  type: z.enum(['flat', 'shed', 'gable', 'hip']),
  pitch_deg: finite.min(0).max(75),
  ridgeAngle_deg: finite,
  eavesHeight_m: finite.nonnegative(),
  overhang_m: finite.nonnegative(),
  constructionId: z.string().min(1).optional(),
});

const storey = z.object({
  id: z.string().min(1),
  name: z.string(),
  elevation_m: finite,
  height_m: positive,
  corners: z.record(z.string(), corner),
  walls: z.record(z.string(), wall),
  rooms: z.record(z.string(), room),
  openings: z.record(z.string(), opening),
  roof: roof.nullable(),
  floorConstructionId: z.string().min(1).optional(),
  ceilingConstructionId: z.string().min(1).optional(),
});

const elementKind = z.enum([
  'exteriorWall',
  'interiorWall',
  'roof',
  'groundFloor',
  'intermediateFloor',
  'topCeiling',
]);

const layer = z.object({
  materialId: z.string().min(1),
  thickness_m: positive,
  inhomogeneous: z
    .object({ materialId: z.string().min(1), fraction: finite.gt(0).lt(1) })
    .optional(),
  ventilation: z.enum(['unventilated', 'slightlyVentilated', 'wellVentilated']).optional(),
});

const construction = z.object({
  id: z.string().min(1),
  name: z.string(),
  kind: elementKind,
  layers: z.array(layer),
  referenceIndex: finite.min(0).optional(),
});

export const projectSchema = z.object({
  schemaVersion: z.literal(PROJECT_SCHEMA_VERSION),
  name: z.string(),
  storeys: z.array(storey).min(1),
  constructions: z.record(z.string(), construction),
  defaultConstructions: z.partialRecord(elementKind, z.string().min(1)),
  energy: energySchema,
  measures: z.array(measure),
});

export type RawProject = z.infer<typeof projectSchema>;

/** Returns a description of the first cross-record inconsistency, or undefined if consistent. */
export function findIntegrityProblem(project: RawProject): string | undefined {
  return findStoreyProblem(project) ?? findConstructionProblem(project);
}

function findConstructionProblem(project: RawProject): string | undefined {
  const known = (id: string | undefined) => id === undefined || id in project.constructions;
  for (const [key, c] of Object.entries(project.constructions)) {
    if (key !== c.id) return `constructions key ${key} != id ${c.id}`;
  }
  for (const [kind, id] of Object.entries(project.defaultConstructions)) {
    if (!known(id)) return `default ${kind} references a missing construction`;
  }
  for (const s of project.storeys) {
    const refs = [s.floorConstructionId, s.ceilingConstructionId, s.roof?.constructionId];
    refs.push(...Object.values(s.walls).map((w) => w.constructionId));
    if (!refs.every(known)) return `storey ${s.id} references a missing construction`;
  }
  return undefined;
}

function findStoreyProblem(project: RawProject): string | undefined {
  for (const s of project.storeys) {
    const tables = { corners: s.corners, walls: s.walls, rooms: s.rooms, openings: s.openings };
    for (const [table, records] of Object.entries(tables)) {
      for (const [key, record] of Object.entries(records)) {
        if (key !== record.id) return `storey ${s.id}: ${table} key ${key} != id ${record.id}`;
      }
    }
    for (const w of Object.values(s.walls)) {
      if (w.startId === w.endId) return `wall ${w.id} starts and ends at the same corner`;
      if (!s.corners[w.startId] || !s.corners[w.endId]) {
        return `wall ${w.id} references a missing corner`;
      }
    }
    for (const o of Object.values(s.openings)) {
      if (!s.walls[o.wallId]) return `opening ${o.id} references a missing wall`;
    }
  }
  return undefined;
}

/** Brands are compile-time only, so a validated raw project is a Project. */
export const asProject = (raw: RawProject): Project => raw as unknown as Project;
