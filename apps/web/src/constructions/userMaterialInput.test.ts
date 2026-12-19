import { describe, expect, it } from 'vitest';
import { userMaterialFromForm } from './userMaterialInput';

const empty = { name: '', manufacturer: '', lambda: '', rho: '', c: '', mu: '', notes: '' };

describe('userMaterialFromForm', () => {
  it('needs a name and a positive λ', () => {
    expect(userMaterialFromForm(empty, 'insulation')).toBeUndefined();
    expect(
      userMaterialFromForm({ ...empty, name: 'X', lambda: '0' }, 'insulation'),
    ).toBeUndefined();
  });

  it('parses German decimals and μ pairs', () => {
    const m = userMaterialFromForm(
      { ...empty, name: ' Holzfaser ', lambda: '0,040', rho: '140', mu: '3/5', notes: 'DB' },
      'insulation',
    );
    expect(m).toMatchObject({
      name_de: 'Holzfaser',
      lambda_W_mK: 0.04,
      rho_kg_m3: 140,
      mu: { min: 3, max: 5 },
      notes: 'DB',
    });
    expect(m && 'manufacturer' in m).toBe(false);
  });
});
