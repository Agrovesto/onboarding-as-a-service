/// <reference types="vite/client" />

declare module '*.xlsx' {
  const src: string;
  export default src;
}

declare module 'file-saver' {
  export function saveAs(blob: Blob | MediaSource, filename?: string): void;
}
