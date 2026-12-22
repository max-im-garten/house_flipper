import type { NewRoomEmitter, PanelRadiatorType } from '@hf/model';
import type { Translate } from './demoHouse';

const panel = (
  panelType: PanelRadiatorType,
  height_m: number,
  length_m: number,
): NewRoomEmitter => ({
  kind: 'panelRadiator',
  panelType,
  height_m,
  length_m,
});

/**
 * Emitters of the demo rooms, by room name key: type 22 compact radiators under the windows,
 * sized so every room is covered at the house's 55/45 °C (with the catalogue's typical values);
 * at 45/35 °C most become too small, which is what the heat-pump check should show.
 */
export function demoEmitters(nameKey: string, t: Translate): readonly NewRoomEmitter[] {
  switch (nameKey) {
    case 'demo.room.living':
      return [
        panel('22', 0.6, 1.2),
        panel('22', 0.6, 1.2),
        panel('22', 0.6, 1.2),
        panel('22', 0.6, 1),
      ];
    case 'demo.room.kitchen':
      return [panel('22', 0.5, 1), panel('22', 0.5, 1)];
    case 'demo.room.hall':
      return [panel('11', 0.6, 0.6)];
    case 'demo.room.wc':
      return [panel('22', 0.9, 1.2)];
    case 'demo.room.bedroom':
      return [panel('22', 0.6, 2), panel('22', 0.6, 1.8)];
    case 'demo.room.child':
      return [panel('22', 0.6, 1.4)];
    case 'demo.room.bath':
      return [
        panel('22', 0.9, 1.6),
        { kind: 'other', label: t('demo.emitter.towel'), Phi_n_W: 800, exponent_n: 1.3 },
      ];
    default:
      return [];
  }
}
