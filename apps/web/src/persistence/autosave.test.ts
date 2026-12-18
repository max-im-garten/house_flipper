import 'fake-indexeddb/auto';
import { set } from 'idb-keyval';
import { describe, expect, it, vi } from 'vitest';
import { addStoreyOnTop, createProject } from '@hf/model';
import { clearAutosave, loadAutosave, saveAutosave } from './autosave';

describe('autosave', () => {
  it('round-trips and clears', async () => {
    expect(await loadAutosave()).toBeUndefined();
    const project = addStoreyOnTop(createProject('Haus', 'EG'), 'OG').project;
    await saveAutosave(project);
    expect(await loadAutosave()).toEqual(project);
    await clearAutosave();
    expect(await loadAutosave()).toBeUndefined();
  });

  it('ignores corrupt data with a warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await set('house-flipper:autosave', '{broken');
    expect(await loadAutosave()).toBeUndefined();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
