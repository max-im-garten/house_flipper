import { useTranslation } from 'react-i18next';
import { IconButton } from './LayerRow';

/** The drawn line (Bezugslinie) as a 0-width row in the layer stack, movable in half-layer steps. */
export function ReferenceRow(props: {
  readonly inLayer: string | undefined;
  readonly canMoveUp: boolean;
  readonly canMoveDown: boolean;
  readonly onMove: (delta: number) => void;
}) {
  const { t } = useTranslation();
  return (
    <li
      className="mb-2 flex items-center gap-1 border-y-2 border-dashed border-sky-500 px-2 py-0.5 text-xs text-sky-800"
      data-testid="reference-line"
    >
      <span className="flex-1" title={t('construction.referenceHelp')}>
        {t('construction.reference')}
        {props.inLayer && ` – ${t('construction.referenceInLayer', { layer: props.inLayer })}`}
      </span>
      <IconButton
        label={t('construction.referenceUp')}
        text="↑"
        disabled={!props.canMoveUp}
        onClick={() => props.onMove(-0.5)}
      />
      <IconButton
        label={t('construction.referenceDown')}
        text="↓"
        disabled={!props.canMoveDown}
        onClick={() => props.onMove(0.5)}
      />
    </li>
  );
}
