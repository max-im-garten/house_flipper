// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { createProject } from '@hf/model';
import { saveProjectFile } from './fileIO';

describe('saveProjectFile download fallback', () => {
  it('downloads a .hfp file via an anchor when no picker exists', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    const names: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      names.push(this.download);
    });
    const result = await saveProjectFile(createProject('Haus', 'EG'), 'haus');
    expect(result).toBe('saved');
    expect(names).toEqual(['haus.hfp']);
  });
});
