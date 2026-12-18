import { z } from 'zod';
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
});

const room = z.object({
  id: z.string().min(1),
  anchor: z.object(point),
  name: z.string(),
  use: roomUse,
});

const opening = z.object({
  id: z.string().min(1),
  wallId: z.string().min(1),
  kind: z.enum(['window', 'door']),
  center_m: finite.nonnegative(),
  width_m: positive,
  height_m: positive,
  sill_m: finite.nonnegative(),
});

const roof = z.object({
  type: z.enum(['flat', 'shed', 'gable', 'hip']),
  pitch_deg: finite.min(0).max(75),
  ridgeAngle_deg: finite,
  eavesHeight_m: finite.nonnegative(),
  overhang_m: finite.nonnegative(),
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
});

export const projectSchema = z.object({
  schemaVersion: z.literal(PROJECT_SCHEMA_VERSION),
  name: z.string(),
  storeys: z.array(storey).min(1),
});

export type RawProject = z.infer<typeof projectSchema>;

/** Returns a description of the first cross-record inconsistency, or undefined if consistent. */
export function findIntegrityProblem(project: RawProject): string | undefined {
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
