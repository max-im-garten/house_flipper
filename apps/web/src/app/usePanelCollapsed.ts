import { useState } from 'react';

/** Collapsed state of a side panel, remembered across reloads (localStorage). */
export function usePanelCollapsed(key: string): readonly [boolean, (collapsed: boolean) => void] {
  const storageKey = `hf.panel.${key}.collapsed`;
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(storageKey) === '1');
  const set = (value: boolean) => {
    setCollapsed(value);
    localStorage.setItem(storageKey, value ? '1' : '0');
  };
  return [collapsed, set];
}
