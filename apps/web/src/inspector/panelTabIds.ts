import type { PanelTab } from '../state/projectStore';

/** Element ids that link the panel tabs with their tab panel (aria-controls / aria-labelledby). */
export const tabId = (tab: PanelTab): string => `panel-tab-${tab}`;
export const tabPanelId = 'panel-tabpanel';
