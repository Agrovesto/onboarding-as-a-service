import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export type PdfPageOrientation = 'landscape' | 'portrait';

export interface ExportTableToPdfOptions {
  /** Title rendered above the table. */
  title: string;
  /** Column header labels. */
  headers: string[];
  /** Table body rows; each inner array must match {@link headers} length. */
  rows: string[][];
  /** Download filename with or without `.pdf` extension. */
  fileName: string;
  /** Page orientation; defaults to landscape for wide tables. */
  orientation?: PdfPageOrientation;
  /** Optional per-column width overrides keyed by column index. */
  columnStyles?: Record<number, { cellWidth: number }>;
}

/**
 * Normalizes a filename so it always ends with `.pdf`.
 *
 * @param fileName - Raw filename from the caller.
 * @returns Filename guaranteed to end with `.pdf`.
 */
export const normalizePdfFileName = (fileName: string): string =>
  fileName.toLowerCase().endsWith('.pdf') ? fileName : `${fileName}.pdf`;

/**
 * Generates and downloads a PDF table document using jspdf-autotable.
 *
 * Side effects: triggers a browser file download.
 *
 * @param options - Table content and layout options.
 */
export const exportTableToPdf = ({
  title,
  headers,
  rows,
  fileName,
  orientation = 'landscape',
  columnStyles,
}: ExportTableToPdfOptions): void => {
  const doc = new jsPDF({ orientation, unit: 'pt', format: 'a4' });

  doc.setFontSize(14);
  doc.text(title, 40, 40);

  autoTable(doc, {
    head: [headers],
    body: rows,
    startY: 56,
    margin: { left: 40, right: 40 },
    styles: {
      fontSize: 8,
      cellPadding: 6,
      overflow: 'linebreak',
      valign: 'middle',
    },
    headStyles: {
      fillColor: [5, 150, 105],
      textColor: [255, 255, 255],
      fontSize: 8,
    },
    ...(columnStyles ? { columnStyles } : {}),
  });

  doc.save(normalizePdfFileName(fileName));
};
