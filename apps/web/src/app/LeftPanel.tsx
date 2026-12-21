import { useTranslation } from 'react-i18next';
import { CollapseButton, CollapsedPanel } from './CollapsedPanel';
import { StoreyTabs } from './StoreyTabs';
import { ToolPanel } from './ToolPanel';
import { usePanelCollapsed } from './usePanelCollapsed';

/** Left side panel: tools on top, storeys below; can be collapsed to a thin strip. */
export function LeftPanel() {
  const { t } = useTranslation();
  const [collapsed, setCollapsed] = usePanelCollapsed('left');
  const label = t('tool.title');
  if (collapsed)
    return (
      <CollapsedPanel
        side="left"
        label={label}
        onOpen={() => setCollapsed(false)}
        testId="left-panel-open"
      />
    );
  return (
    <nav className="relative flex w-44 shrink-0 flex-col gap-4 overflow-y-auto border-r border-border bg-surface-muted p-2 text-sm">
      <div className="absolute top-1.5 right-1">
        <CollapseButton
          side="left"
          label={label}
          onClose={() => setCollapsed(true)}
          testId="left-panel-close"
        />
      </div>
      <ToolPanel />
      <StoreyTabs />
    </nav>
  );
}
