import { describe, expect, it } from 'vitest';
import { REFERENCE_CLIMATE, climateForPostcode } from './index';

describe('climateForPostcode', () => {
  it.each([
    ['14467', 'Potsdam', -12.3, 9.9, 'try-4'],
    ['80331', 'München', -11.3, 10.1, 'try-13'],
    ['20095', 'Hamburg', -8.2, 10.6, 'try-3'],
    ['01067', 'Dresden', -12.4, 10.4, 'try-4'],
  ])('%s -> %s', (plz, town, thetaE, thetaMe, regionId) => {
    const site = climateForPostcode(plz);
    expect(site.matchedBy).toBe('postcode');
    expect(site.location).toBe(town);
    expect(site.designOutdoorTemp_C).toBeCloseTo(thetaE, 6);
    expect(site.annualMeanTemp_C).toBeCloseTo(thetaMe, 6);
    expect(site.region.id).toBe(regionId);
  });

  it('keeps Mannheim inside the published DIN/TS 12831-1 range (-10.8 .. -10.0)', () => {
    expect(climateForPostcode('68159').designOutdoorTemp_C).toBe(-10);
  });

  it('maps a small town via its two-digit postcode area', () => {
    expect(climateForPostcode('83471').location).toBe('München');
  });

  it.each(['', '  ', '1234', '123456', 'abcde', '00000', '05123'])('falls back for "%s"', (plz) => {
    const site = climateForPostcode(plz);
    expect(site.matchedBy).toBe('fallback');
    expect(site.region).toBe(REFERENCE_CLIMATE);
    expect(site.designOutdoorTemp_C).toBeUndefined();
    expect(site.annualMeanTemp_C).toBeUndefined();
    expect(site.location).toBeUndefined();
  });

  it('accepts surrounding whitespace', () => {
    expect(climateForPostcode(' 14467 ').location).toBe('Potsdam');
  });
});
