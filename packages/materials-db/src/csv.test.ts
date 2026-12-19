import { describe, expect, it } from 'vitest';
import { parseCsv } from './csv';

describe('parseCsv', () => {
  it('parses quoted fields with commas, escaped quotes and CRLF', () => {
    const rows = parseCsv('id,name,note\r\na,"Ytong PV 2-0,35","say ""hi"""\r\nb,plain,\r\n');
    expect(rows).toEqual([
      { id: 'a', name: 'Ytong PV 2-0,35', note: 'say "hi"' },
      { id: 'b', name: 'plain', note: '' },
    ]);
  });

  it('skips empty lines and handles a missing trailing newline', () => {
    expect(parseCsv('x,y\n\n1,2')).toEqual([{ x: '1', y: '2' }]);
  });
});
