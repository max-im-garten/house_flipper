import { seedCatalogue } from '@hf/materials-db';
import { describe, expect, it } from 'vitest';
import { buildDemoHouse } from '../demo/demoHouse';
import { overlayData, NO_OVERLAY } from './overlayData';
import { NEUTRAL } from './metricScales';

const project = buildDemoHouse((key) => key);
const catalogue = seedCatalogue();

describe('overlayData', () => {
  it('is empty without a metric', () => {
    expect(overlayData('none', project, catalogue)).toBe(NO_OVERLAY);
  });

  it('colours exterior walls and windows by U, but not interior walls', () => {
    const o = overlayData('U', project, catalogue);
    const ground = project.storeys[0];
    const ext = Object.values(ground?.walls ?? {}).find((w) => w.kind === 'exterior');
    const int = Object.values(ground?.walls ?? {}).find((w) => w.kind === 'interior');
    expect(o.elementColours.get(`${ground?.id}:wall:${ext?.id}`)).toMatch(/^#/);
    expect(o.elementColours.has(`${ground?.id}:wall:${int?.id}`)).toBe(false);
    const window = Object.values(ground?.openings ?? {}).find((x) => x.kind === 'window');
    const wallColour = o.elementColours.get(`${ground?.id}:wall:${ext?.id}`);
    expect(o.elementColours.get(`${ground?.id}:opening:${window?.id}`)).not.toBe(wallColour);
    expect([...o.elementColours.values()]).not.toContain(NEUTRAL);
  });

  it('colours rooms by heat load per floor area', () => {
    const o = overlayData('roomLoad', project, catalogue);
    expect(o.roomColours.size).toBeGreaterThan(0);
    expect(o.roomColours.size).toBe(o.roomLoads_W_m2.size);
    expect(o.elementColours.size).toBe(0);
  });
});
