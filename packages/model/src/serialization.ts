import { z } from 'zod';
import { DEFAULT_ENERGY_SETTINGS } from './energyTypes';
import { asProject, findIntegrityProblem, projectSchema } from './projectSchema';
import { PROJECT_SCHEMA_VERSION, type Project } from './types';

export const PROJECT_FORMAT = 'house-flipper-project';

export type ParseErrorCode =
  | 'invalid-json'
  | 'wrong-format'
  | 'unsupported-version'
  | 'invalid-structure'
  | 'broken-reference';

export interface ParseError {
  readonly code: ParseErrorCode;
  /** English developer message; the UI translates by `code`. */
  readonly detail: string;
}

export type ParseResult =
  | { readonly ok: true; readonly project: Project }
  | { readonly ok: false; readonly error: ParseError };

/** Migration from schema version n to n+1, keyed by n. Operates on the raw project object. */
export type Migrations = Readonly<Record<number, (raw: unknown) => unknown>>;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/**
 * Schema history. 1 → 2: storeys gained `openings` and `roof`. 2 → 3: project gained
 * `constructions` and `defaultConstructions` (element references are optional, so old elements
 * simply use the defaults). 3 → 4: project gained `energy` (site, ventilation, heating system),
 * filled with the defaults.
 */
export const migrations: Migrations = {
  1: (raw) => {
    if (!isRecord(raw) || !Array.isArray(raw['storeys'])) return raw;
    const storeys: unknown[] = raw['storeys'];
    return {
      ...raw,
      schemaVersion: 2,
      storeys: storeys.map((s) => (isRecord(s) ? { openings: {}, roof: null, ...s } : s)),
    };
  },
  2: (raw) =>
    isRecord(raw) ? { constructions: {}, defaultConstructions: {}, ...raw, schemaVersion: 3 } : raw,
  3: (raw) => (isRecord(raw) ? { energy: DEFAULT_ENERGY_SETTINGS, ...raw, schemaVersion: 4 } : raw),
  // v5: walls get side widths (derived on load) and constructions a reference line; old centre
  // lines are reinterpreted as reference lines (user decision 2026-12-19).
  4: (raw) => (isRecord(raw) ? { ...raw, schemaVersion: 5 } : raw),
  // v6: project gained `measures` (refurbishment plan), empty for old files.
  5: (raw) => (isRecord(raw) ? { measures: [], ...raw, schemaVersion: 6 } : raw),
};

export interface ParseOptions {
  readonly migrations?: Migrations;
  readonly currentVersion?: number;
}

const envelopeSchema = z.object({
  format: z.literal(PROJECT_FORMAT),
  schemaVersion: z.number().int().min(0),
  savedAt: z.string(),
  project: z.unknown(),
});

export function serializeProject(project: Project, now: Date = new Date()): string {
  const envelope = {
    format: PROJECT_FORMAT,
    schemaVersion: PROJECT_SCHEMA_VERSION,
    savedAt: now.toISOString(),
    project,
  };
  return JSON.stringify(envelope, null, 2);
}

const fail = (code: ParseErrorCode, detail: string): ParseResult => ({
  ok: false,
  error: { code, detail },
});

/** Applies migrations from `from` up to `to`; returns undefined if one is missing. */
function migrate(raw: unknown, from: number, to: number, table: Migrations): unknown {
  let current = raw;
  for (let v = from; v < to; v += 1) {
    const step = table[v];
    if (!step) return undefined;
    current = step(current);
  }
  return current;
}

export function parseProject(text: string, options: ParseOptions = {}): ParseResult {
  const table = options.migrations ?? migrations;
  const currentVersion = options.currentVersion ?? PROJECT_SCHEMA_VERSION;

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (e) {
    return fail('invalid-json', e instanceof Error ? e.message : 'unparseable');
  }

  const envelope = envelopeSchema.safeParse(json);
  if (!envelope.success) return fail('wrong-format', envelope.error.message);
  const { schemaVersion, project: rawProject } = envelope.data;
  if (schemaVersion > currentVersion) {
    return fail('unsupported-version', `file version ${schemaVersion} > ${currentVersion}`);
  }

  const migrated = migrate(rawProject, schemaVersion, currentVersion, table);
  if (migrated === undefined) {
    return fail('unsupported-version', `no migration path from version ${schemaVersion}`);
  }

  const parsed = projectSchema.safeParse(migrated);
  if (!parsed.success) return fail('invalid-structure', parsed.error.message);
  const problem = findIntegrityProblem(parsed.data);
  if (problem) return fail('broken-reference', problem);
  return { ok: true, project: asProject(parsed.data) };
}
