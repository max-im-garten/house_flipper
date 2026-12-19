import { useTranslation } from 'react-i18next';
import type { useResizablePanel } from './useResizablePanel';

type HandleProps = ReturnType<typeof useResizablePanel>['handleProps'];

/** Grab bar on the left edge of the right-hand panel. */
export function PanelResizeHandle({
  width,
  handleProps,
}: {
  readonly width: number;
  readonly handleProps: HandleProps;
}) {
  const { t } = useTranslation();
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={t('app.resizePanel')}
      aria-valuenow={width}
      title={t('app.resizePanel')}
      tabIndex={0}
      data-testid="panel-resize-handle"
      className="absolute inset-y-0 left-0 z-10 w-2 -translate-x-1/2 cursor-col-resize touch-none hover:bg-sky-400/70 focus:bg-sky-400/70 focus:outline-none active:bg-sky-500"
      {...handleProps}
    />
  );
}
