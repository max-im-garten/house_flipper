# Heat balance and room heat load: design note

Files (all in `src/`): `transmission.ts`, `ventilationCoefficient.ts`, `solarGains.ts`, `utilisationFactor.ts`, `monthlyHeatBalance.ts` (DIN V 4108-6:2003 monthly method), `designTemperatures.ts`, `roomHeatLoad.ts`, `roomHeatLoadTypes.ts` (DIN EN 12831-1:2017 simplified).

## Verification status (read before trusting numbers)

Written without access to the standards' text. Formulas are standard, but **table values and table numbers were recalled, not looked up**, and must be checked by a human against the documents: F_x (Tabelle 3), n = 0.7/0.6, C_wirk 15/50 Wh/(m³K), F_W 0.9, F_F 0.7, F_S 0.9, q_i 5 W/m², τ_0 = 16 h, design indoor temperatures, n50 defaults, e = 0.03, b_u = 0.5, f_g1 = 1.45. No worked example of a standard was reproduced; all tests are hand calculations written out in the test comments.

## Design decisions

- Net air volume V = 0.76·V_e is applied inside `ventilationCoefficient_W_K`; callers pass V_e.
- Ground elements use F_x = 0.6 (no ISO 13370). In the room heat load the caller passes `U_equiv` as `U_W_m2K` for ground surfaces (the B' dependent table is not implemented).
- Months with Q_l <= 0 return gamma = Infinity, eta = 0, Q_h = 0.
- Windows without `g_perp` give no solar gain; opaque solar gains are neglected.
- Room load: no heating-up reserve (Φ_RH), no thermal-bridge differentiation beyond ΔU_WB on outdoor surfaces. Balanced ventilation scales only the hygienic minimum flow by (1 − η_rec).
- `buildingHeatLoad` is the plain sum of room loads. The standard's building-level value nets out internal transfers between heated rooms and uses the lowest ground reference; here adjacent-room terms are kept per room (they can be negative), so the sum is exact only if adjacent rooms are modelled symmetrically.
- `VentilationKind` does not exist in `@hf/model` on this branch; `HeatLoadVentilationKind` is a local structural copy to unify at integration.

## Proposed ADR

2026-xx: Heating energy uses the DIN V 4108-6 monthly method (equivalent to DIN EN ISO 13790 monthly), room heat load the simplified DIN EN 12831-1 / DIN/TS 12831-1 method, both as pure functions in `@hf/physics`. Why: runs in the worker and in Node tests, closed-form and traceable per formula, sufficient for homeowner orientation. Ground handled by F_x / U_equiv until ISO 13370 is added.
