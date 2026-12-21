import { useTranslation } from 'react-i18next';

/** The thin strip a collapsed side panel leaves: one button to open it again. */
export function CollapsedPanel(props: {
  readonly side: 'left' | 'right';
  readonly label: string;
  readonly onOpen: () => void;
  readonly testId: string;
}) {
  const { t } = useTranslation();
  const border = props.side === 'left' ? 'border-r' : 'border-l';
  return (
    <div
      className={`flex w-8 shrink-0 flex-col items-center ${border} border-border bg-surface-muted pt-2`}
    >
      <button
        type="button"
        className="rounded px-1 py-2 text-xs text-muted [writing-mode:vertical-rl] hover:bg-slate-200"
        aria-label={t('app.showPanel', { panel: props.label })}
        aria-expanded={false}
        data-testid={props.testId}
        onClick={props.onOpen}
      >
        {props.side === 'left' ? '»' : '«'} {props.label}
      </button>
    </div>
  );
}

/** Small "hide panel" button for a panel header. */
export function CollapseButton(props: {
  readonly side: 'left' | 'right';
  readonly label: string;
  readonly onClose: () => void;
  readonly testId: string;
}) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className="rounded px-1.5 text-muted hover:bg-slate-200"
      aria-label={t('app.hidePanel', { panel: props.label })}
      title={t('app.hidePanel', { panel: props.label })}
      aria-expanded
      data-testid={props.testId}
      onClick={props.onClose}
    >
      {props.side === 'left' ? '«' : '»'}
    </button>
  );
}
