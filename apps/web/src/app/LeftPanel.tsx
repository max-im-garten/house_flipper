import { StoreyTabs } from './StoreyTabs';
import { ToolPanel } from './ToolPanel';

/** Left side panel: tools on top, storeys below. */
export function LeftPanel() {
  return (
    <nav className="flex w-44 shrink-0 flex-col gap-4 overflow-y-auto border-r border-slate-300 bg-slate-50 p-2 text-sm">
      <ToolPanel />
      <StoreyTabs />
    </nav>
  );
}
