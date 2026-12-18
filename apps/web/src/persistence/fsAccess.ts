/** Minimal typing of the File System Access API (not part of TypeScript's DOM lib). */
export interface FilePickerAcceptType {
  description: string;
  accept: Record<string, string[]>;
}

export interface WritableFileHandle {
  createWritable(): Promise<{ write(data: string): Promise<void>; close(): Promise<void> }>;
}

export interface ReadableFileHandle {
  getFile(): Promise<File>;
}

export interface FsAccessWindow {
  showSaveFilePicker?: (options: {
    suggestedName: string;
    types: FilePickerAcceptType[];
  }) => Promise<WritableFileHandle>;
  showOpenFilePicker?: (options: {
    types: FilePickerAcceptType[];
    multiple: false;
  }) => Promise<ReadableFileHandle[]>;
}

export const HFP_TYPES: FilePickerAcceptType[] = [
  { description: 'House Flipper', accept: { 'application/json': ['.hfp'] } },
];

export const isAbort = (e: unknown): boolean =>
  e instanceof DOMException && e.name === 'AbortError';
