export type ClientTableExportFormat = 'csv' | 'pdf';

export interface ClientTableExportOption {
  label: string;
  format: ClientTableExportFormat;
}

/** Shared CSV/PDF export options for client-side table exports. */
export const CLIENT_TABLE_EXPORT_OPTIONS: ClientTableExportOption[] = [
  { label: 'CSV', format: 'csv' },
  { label: 'PDF', format: 'pdf' },
];
