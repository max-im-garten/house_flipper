import { describe, expect, it } from 'vitest';
import { NetworkBuilder } from './network';
import { Stepper } from './stepper';

/**
 * Step response of a single-layer slab: thickness L, initially 0 °C, surface x = 0 held at
 * θ1 from t = 0, surface x = L adiabatic. Analytical solution (Carslaw & Jaeger, "Conduction of
 * Heat in Solids", 2nd ed., §3.3, Eq. (3.3.7) mirrored):
 *   θ/θ1 = 1 − Σ_n 4/((2n+1)π) · sin(λ_n·x/L) · exp(−λ_n²·Fo), λ_n = (2n+1)π/2, Fo = a·t/L².
 */
function analytical(x_m: number, t_s: number, L_m: number, a_m2_s: number): number {
  let sum = 0;
  for (let n = 0; n < 200; n++) {
    const lambda = ((2 * n + 1) * Math.PI) / 2;
    sum +=
      (4 / ((2 * n + 1) * Math.PI)) *
      Math.sin((lambda * x_m) / L_m) *
      Math.exp(-lambda * lambda * ((a_m2_s * t_s) / (L_m * L_m)));
  }
  return 1 - sum;
}

describe('implicit Euler stepper', () => {
  it('single-layer wall step response matches the analytical solution', () => {
    // Concrete: λ = 2.0 W/(mK), ρ = 2400 kg/m³, c = 1000 J/(kgK) → a = 8.33e-7 m²/s; L = 0.2 m.
    const L = 0.2;
    const lambda = 2;
    const rhoC = 2400 * 1000;
    const cells = 40;
    const dx = L / cells;
    const b = new NetworkBuilder();
    const nodes = Array.from({ length: cells }, () => b.addNode(rhoC * dx));
    for (let i = 1; i < cells; i++) b.link(nodes[i - 1] ?? 0, nodes[i] ?? 0, lambda / dx);
    b.linkBoundary(nodes[0] ?? 0, 0, lambda / (dx / 2));
    const stepper = new Stepper(b.build(), [], 300, 0);
    const input = { boundary_C: [1], gains_W: [], setpoint_C: [], enabled: [] };
    const a = lambda / rhoC;
    for (let step = 1; step <= 24 * 12 * 2; step++) {
      stepper.step(input);
      if (step % (6 * 12) !== 0) continue;
      for (const i of [0, cells / 2, cells - 1]) {
        const x = (i + 0.5) * dx;
        expect(stepper.temps_C[i] ?? 0).toBeCloseTo(analytical(x, step * 300, L, a), 2);
      }
    }
  });

  it('conserves energy: heat in = stored + lost (to rounding)', () => {
    const b = new NetworkBuilder();
    const air = b.addNode(50_000, true);
    const wall = [b.addNode(2e6), b.addNode(2e6), b.addNode(1e5)];
    b.link(air, wall[0] ?? 0, 30);
    b.link(wall[0] ?? 0, wall[1] ?? 0, 20);
    b.link(wall[1] ?? 0, wall[2] ?? 0, 5);
    b.linkBoundary(wall[2] ?? 0, 0, 40);
    b.linkBoundary(air, 0, 10);
    const heater = { sensor: air, inject: [{ node: air, weight: 1 }], maxPower_W: 800, band_K: 1 };
    const stepper = new Stepper(b.build(), [heater], 3600, 10);
    let inJ = 0;
    let balance = 0;
    for (let h = 0; h < 24 * 14; h++) {
      const { energy } = stepper.step({
        boundary_C: [-5 + 5 * Math.sin((2 * Math.PI * h) / 24)],
        gains_W: [h % 24 > 8 && h % 24 < 16 ? 300 : 0],
        setpoint_C: [h % 24 < 6 ? 16 : 20],
        enabled: [true],
      });
      inJ += energy.heating_J + energy.gains_J;
      balance += energy.heating_J + energy.gains_J - energy.stored_J - energy.lost_J;
    }
    expect(Math.abs(balance) / inJ).toBeLessThan(1e-9);
  });
});
