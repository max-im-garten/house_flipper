import { describe, expect, it } from 'vitest';
import { withThermalBridgeSurcharge } from './thermalBridge';

describe('thermal bridge surcharge (DIN V 4108-6 / GEG §24)', () => {
  it('adds ΔU_WB to the element U-value', () => {
    expect(withThermalBridgeSurcharge(0.24, 'default')).toBeCloseTo(0.34, 9);
    expect(withThermalBridgeSurcharge(0.24, 'beiblatt2CategoryA')).toBeCloseTo(0.29, 9);
    expect(withThermalBridgeSurcharge(0.24, 'beiblatt2CategoryB')).toBeCloseTo(0.27, 9);
    expect(withThermalBridgeSurcharge(0.24, 'none')).toBe(0.24);
  });
});
