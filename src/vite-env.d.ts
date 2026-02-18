/// <reference types="vite/client" />

declare module 'file-saver' {
  export function saveAs(blob: Blob | MediaSource, filename?: string): void;
}
