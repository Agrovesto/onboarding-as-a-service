const escapeCsvCell = (value: string): string => {
    if (/[",\n]/.test(value)) {
        return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
};

export interface ExportRowsToCsvParams {
    headers: string[];
    rows: string[][];
    fileName: string;
}

/** Builds a CSV blob from headers + rows and triggers a browser download. No external deps. */
export const exportRowsToCsv = ({ headers, rows, fileName }: ExportRowsToCsvParams): void => {
    const lines = [headers, ...rows].map((line) => line.map(escapeCsvCell).join(','));
    const csvContent = lines.join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName.endsWith('.csv') ? fileName : `${fileName}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};