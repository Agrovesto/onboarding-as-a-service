import { ChevronDown, Loader2, Search } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';

import { ExportIcon } from '../iconSvgs';

import TablePagination, { TablePaginationProps } from './TablePagination';

export interface AppTableColumn<T> {
    /** Unique key for the column (also used as React key) */
    key: string;
    /** Column header label */
    header: React.ReactNode;
    /** Full control over cell rendering (row, row index, absolute serial number) */
    render?: (row: T, index: number, serialNumber: number) => React.ReactNode;
    /** Simpler alternative to `render` when no custom markup is needed */
    accessor?: keyof T | ((row: T) => React.ReactNode);
    /** Extra classes for every <td> in this column */
    cellClassName?: string;
    /** Extra classes for the <th> */
    headerClassName?: string;
    /** Width hint, e.g. 'w-32' */
    width?: string;
    /**
     * Omit this column from the stacked mobile card view (e.g. redundant
     * data, or a column that only makes sense in a wide grid). Still shown
     * in the desktop table.
     */
    hideOnMobile?: boolean;
    /**
     * Label used for this field in the mobile card view. Defaults to
     * `header`. Useful when `header` is a node (icon, etc.) that doesn't
     * read well as an inline label.
     */
    mobileLabel?: React.ReactNode;
    /**
     * Render this column in the mobile card's top row (next to the serial
     * number) instead of the field list below. Intended for row actions
     * (view/edit/delete buttons) that should stay reachable at a glance.
     */
    mobileHeaderAction?: boolean;
}

/* ---------------------------------------------------------------------- */
/*  Generic filter / export toolbar types                                 */
/* ---------------------------------------------------------------------- */

export type AppTableFilterFieldType = 'search' | 'select' | 'date' | 'dateRange' | 'custom';

export interface AppTableFilterOption {
    label: string;
    value: string;
}

export interface AppTableFilterField {
    /** Property name this field reads/writes in the filter values object */
    key: string;
    type: AppTableFilterFieldType;
    /** Used as placeholder (search) / aria-label (everything else) */
    label?: string;
    placeholder?: string;
    /** Options for `select` */
    options?: AppTableFilterOption[];
    /** Debounce delay for `search`, defaults to 400ms */
    debounceMs?: number;
    /** For `dateRange`: property names to read/write "from"/"to". Defaults to `${key}From` / `${key}To` */
    fromKey?: string;
    toKey?: string;
    /** For `custom`: full control. Receives current value at `key` and a setter. */
    render?: (value: any, onChange: (value: any) => void) => React.ReactNode;
    className?: string;
}

/**
 * `F` is the shape of the caller's filter-values object (e.g. `TransactionFilters`).
 * Consumers get full type-safety on `values`/`onChange` when they specify `F`
 * explicitly via `AppTable<Row, MyFilters>`.
 */
export interface AppTableFilterConfig<F extends Record<string, any> = Record<string, any>> {
    fields: AppTableFilterField[];
    values: F;
    onChange: (values: F) => void;
}

export interface AppTableExportOption {
    label: string;
    value: string;
    /**
     * Numeric format code some export APIs expect (e.g. the input-financing
     * export endpoint: 1 = CSV, 2 = PDF). Only needed when using
     * `onExportRequest`; falls back to `Number(value)` if omitted.
     */
    formatCode?: number;
}

export interface AppTableExportConfig<F extends Record<string, any> = Record<string, any>> {
    /** Defaults to a single CSV option if omitted */
    formats?: AppTableExportOption[];

    /** Simple callback: you handle the download yourself (or don't need one). */
    onExport?: (filters: F, format: string) => Promise<void> | void;

    /** Server generates the file as a raw Blob; AppTable handles the actual download. */
    onExportBlob?: (filters: F, format: string) => Promise<{ blob: Blob; fileName: string }>;

    /**
     * Point this straight at an axios-style service function, e.g.:
     *   (filters, format, formatCode) => exportSubscribersForInputFinancing(
     *       { businessCode, organizationCode, currentLoggedInUserRole }, viewType, formatCode
     *   )
     * AppTable calls it with the selected format's `formatCode` and handles
     * the download itself, deriving a filename from `Content-Disposition`
     * when present (falling back to `${exportFileName}.<ext>`).
     */
    onExportRequest?: (
        filters: F,
        format: string,
        formatCode: number,
    ) => Promise<{ data: Blob; headers?: Record<string, any> }>;

    /** Base filename (no extension) used when onExportRequest's response has no Content-Disposition header. Defaults to 'export'. */
    exportFileName?: string;

    buttonLabel?: string;
    /** Pass to control loading state externally; otherwise managed internally */
    isExporting?: boolean;
}

export interface AppTableProps<T, F extends Record<string, any> = Record<string, any>> {
    columns: AppTableColumn<T>[];
    data: T[];
    /** Unique key extractor for each row */
    rowKey: (row: T, index: number) => string | number;

    isLoading?: boolean;
    loadingMessage?: React.ReactNode;

    emptyMessage?: React.ReactNode;

    /** Show a leading "S/n" column with an auto-incrementing serial number */
    showSerialNumber?: boolean;
    /** Column header label for the serial number column */
    serialNumberHeader?: React.ReactNode;
    /** Offset to add to the serial number, e.g. (currentPage - 1) * pageSize */
    serialNumberOffset?: number;

    onRowClick?: (row: T, index: number) => void;

    /** Optional pagination footer, rendered only when data is non-empty and not loading */
    pagination?: TablePaginationProps;

    /** Optional filter bar. Off by default — pass a config to enable it. */
    filterConfig?: AppTableFilterConfig<F>;
    /** Optional export button/dropdown. Off by default — pass a config to enable it. */
    exportConfig?: AppTableExportConfig<F>;
    /**
     * Optional description shown above the table. Renders on the same
     * toolbar row as filters/export, stacked above the filters when both
     * are present.
     */
    description?: React.ReactNode
    /** Extra classes for the toolbar wrapper (filters + export row) */
    toolbarClassName?: string;

    /**
     * Full control over how a row renders as a card on small screens
     * (below `sm`). If omitted, cards are auto-generated from `columns`
     * (skipping any with `hideOnMobile`).
     */
    mobileCardRender?: (row: T, index: number, serialNumber: number) => React.ReactNode;

    /** Extra classes appended to the outer wrapper */
    className?: string;
    /** Extra classes appended to each row (table row + mobile card) */
    rowClassName?: string | ((row: T, index: number) => string);
}

const inputClass =
    'h-10 w-full rounded-[10px] border border-[#e4e4e6] bg-white px-3 text-[13px] text-[#1e1e1e] outline-none transition-colors focus:border-[#059669] placeholder:text-[#686868] placeholder:opacity-100 [&::-webkit-datetime-edit]:text-[#686868] [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-60 [&::-webkit-calendar-picker-indicator]:transition-opacity hover:[&::-webkit-calendar-picker-indicator]:opacity-100 sm:w-auto';

function getCellContent<T>(
    column: AppTableColumn<T>,
    row: T,
    index: number,
    serialNumber: number
): React.ReactNode {
    if (column.render) return column.render(row, index, serialNumber);
    if (typeof column.accessor === 'function') return column.accessor(row);
    if (column.accessor) return (row as any)[column.accessor];
    return null;
}

/* ---------------------------------------------------------------------- */
/*  Toolbar sub-components                                                */
/*                                                                          */
/*  These are internal render helpers, not part of the public API, so     */
/*  they intentionally operate on the widened `Record<string, any>` /     */
/*  `AppTableExportConfig<any>` shapes rather than the caller's generic   */
/*  `F`. TypeScript's generics are invariant enough here that a function  */
/*  parameterized on a specific `F` can't be passed a value typed for a   */
/*  *different* possible `F` — even though at runtime it's always just a  */
/*  plain object. Casting to the widened shape at the call site (in the   */
/*  `AppTable` component below) keeps these helpers reusable across any   */
/*  `F` without weakening the type safety that consumers see on           */
/*  `AppTableProps<T, F>`, `filterConfig`, and `exportConfig`.            */
/* ---------------------------------------------------------------------- */

function SearchFilterField({
    value,
    onChange,
    placeholder,
    debounceMs = 400,
}: Readonly<{
    value: string;
    onChange: (v: string) => void;
    placeholder?: string;
    debounceMs?: number;
}>) {
    const [input, setInput] = useState(value ?? '');

    useEffect(() => {
        setInput(value ?? '');
         
    }, [value]);

    useEffect(() => {
        if (input === (value ?? '')) return;
        const timeout = setTimeout(() => onChange(input), debounceMs);
        return () => clearTimeout(timeout);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [input]);

    return (
        <div className="relative w-full flex-1 sm:max-w-[240px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#686868]" />
            <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={placeholder ?? 'Search'}
                className={`${inputClass} pl-9 text-[#1e1e1e] placeholder:text-[#686868] placeholder:opacity-100`}
                aria-label={placeholder ?? 'Search'}
            />
        </div>
    );
}

function renderFilterField(
    field: AppTableFilterField,
    values: Record<string, any>,
    onChange: (values: Record<string, any>) => void
): React.ReactNode {
    const setField = (key: string, val: any) => onChange({ ...values, [key]: val });

    switch (field.type) {
        case 'search':
            return (
                <SearchFilterField
                    value={values[field.key] ?? ''}
                    onChange={(v) => setField(field.key, v)}
                    placeholder={field.placeholder}
                    debounceMs={field.debounceMs}
                />
            );

        case 'select':
            return (
                <select
                    value={values[field.key] ?? ''}
                    onChange={(e) => setField(field.key, e.target.value)}
                    className={`${inputClass} sm:w-[140px] ${field.className ?? ''}`}
                    aria-label={field.label}
                >
                    {(field.options ?? []).map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label}
                        </option>
                    ))}
                </select>
            );

        case 'date':
            return (
                <input
                    type="date"
                    value={values[field.key] ?? ''}
                    onChange={(e) => setField(field.key, e.target.value)}
                    className={`${inputClass} text-[#1e1e1e] [&::-webkit-datetime-edit]:text-red-400 ${field.className ?? ''}`}
                    aria-label={field.label}
                />
            );

        case 'dateRange': {
            const fromKey = field.fromKey ?? `${field.key}From`;
            const toKey = field.toKey ?? `${field.key}To`;
            return (
                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:flex-nowrap">
                    <input
                        type="date"
                        value={values[fromKey] ?? ''}
                        onChange={(e) => setField(fromKey, e.target.value)}
                        className={inputClass}
                        aria-label={`${field.label ?? 'Date'} from`}
                    />
                    <span className="text-[13px] text-[#686868]">to</span>
                    <input
                        type="date"
                        value={values[toKey] ?? ''}
                        onChange={(e) => setField(toKey, e.target.value)}
                        className={inputClass}
                        aria-label={`${field.label ?? 'Date'} to`}
                    />
                </div>
            );
        }

        case 'custom':
            return field.render ? field.render(values[field.key], (v) => setField(field.key, v)) : null;

        default:
            return null;
    }
}

function downloadBlob(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
}

function extensionForFormatValue(value: string): string {
    const v = value.toLowerCase();
    if (v.includes('csv')) return 'csv';
    if (v.includes('pdf')) return 'pdf';
    if (v.includes('xlsx') || v.includes('excel')) return 'xlsx';
    return v || 'dat';
}

function parseFileNameFromContentDisposition(headers?: Record<string, any>): string | null {
    const cd = headers?.['content-disposition'] ?? headers?.['Content-Disposition'];
    if (!cd) return null;
    const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(cd);
    if (utf8Match?.[1]) {
        try {
            return decodeURIComponent(utf8Match[1]);
        } catch {
            /* fall through to plain filename */
        }
    }
    const match = /filename="?([^";]+)"?/i.exec(cd);
    return match?.[1] ?? null;
}

/**
 * `config` is typed `AppTableExportConfig<any>` rather than a specific `F`
 * because this component is shared across every `AppTable<T, F>` instance
 * regardless of what `F` each one uses — see the note above the toolbar
 * sub-components section for why the generic can't flow through directly.
 */
function ExportMenu({
    config,
    filterValues,
}: Readonly<{
    config: AppTableExportConfig<any>;
    filterValues: Record<string, any>;
}>) {
    const [isOpen, setIsOpen] = useState(false);
    const [internalExporting, setInternalExporting] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    const isControlled = config.isExporting !== undefined;
    const isExporting = isControlled ? !!config.isExporting : internalExporting;

    useEffect(() => {
        if (!isOpen) return;
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    const formats = config.formats ?? [{ label: 'Export as CSV', value: 'csv' }];
    const buttonLabel = config.buttonLabel ?? 'Export';

    const runExport = async (format: string) => {
        setIsOpen(false);
        if (!isControlled) setInternalExporting(true);
        try {
            if (config.onExportRequest) {
                const option = formats.find((f) => f.value === format);
                const formatCode = option?.formatCode ?? Number(format);
                const response = await config.onExportRequest(filterValues, format, formatCode);
                const fileName =
                    parseFileNameFromContentDisposition(response.headers) ??
                    `${config.exportFileName ?? 'export'}.${extensionForFormatValue(format)}`;
                downloadBlob(response.data, fileName);
            } else if (config.onExportBlob) {
                const { blob, fileName } = await config.onExportBlob(filterValues, format);
                downloadBlob(blob, fileName);
            } else {
                await config.onExport?.(filterValues, format);
            }
        } finally {
            if (!isControlled) setInternalExporting(false);
        }
    };

    const triggerClass =
        'inline-flex h-10 w-full items-center justify-center gap-2 rounded-[10px] border border-[#e4e4e6] bg-white px-4 text-[13px] font-medium text-[#686868] shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] transition-colors hover:bg-[#fafafa] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto';

    // Single format: skip the dropdown, act as a direct button.
    if (formats.length <= 1) {
        const format = formats[0]?.value ?? 'csv';
        return (
            <button type="button" onClick={() => void runExport(format)} disabled={isExporting} className={triggerClass}>
                {isExporting ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#686868]" />
                ) : (
                    <ExportIcon />
                )}
                {isExporting ? 'Exporting...' : buttonLabel}
            </button>
        );
    }

    return (
        <div className="relative w-full self-start sm:w-auto lg:self-auto" ref={menuRef}>
            <button
                type="button"
                onClick={() => setIsOpen((open) => !open)}
                disabled={isExporting}
                className={triggerClass}
                aria-haspopup="menu"
                aria-expanded={isOpen}
            >
                {isExporting ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#686868]" />
                ) : (
                    <ExportIcon />
                )}
                {isExporting ? 'Exporting...' : buttonLabel}
                {!isExporting && <ChevronDown className="h-4 w-4 text-[#686868]" />}
            </button>

            {isOpen && !isExporting && (
                <div
                    role="menu"
                    className="absolute right-0 z-10 mt-1 w-44 rounded-[10px] border border-[#e4e4e6] bg-white py-1 shadow-[0px_4px_12px_0px_rgba(16,24,40,0.08)]"
                >
                    {formats.map((opt) => (
                        <button
                            key={opt.value}
                            type="button"
                            role="menuitem"
                            onClick={() => void runExport(opt.value)}
                            className="block w-full px-4 py-2 text-left text-[13px] text-[#1e1e1e] hover:bg-[#fafafa]"
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

/* ---------------------------------------------------------------------- */
/*  AppTable                                                               */
/* ---------------------------------------------------------------------- */

export function AppTable<T, F extends Record<string, any> = Record<string, any>>({
    columns,
    data,
    rowKey,
    isLoading = false,
    loadingMessage = 'Loading...',
    emptyMessage = 'No records found.',
    showSerialNumber = false,
    serialNumberHeader = 'S/n',
    serialNumberOffset = 0,
    onRowClick,
    pagination,
    filterConfig,
    exportConfig,
    description,
    toolbarClassName = '',
    mobileCardRender,
    className = '',
    rowClassName = '',
}: Readonly<AppTableProps<T, F>>) {
    const colSpan = columns.length + (showSerialNumber ? 1 : 0);
    const showToolbar = Boolean(filterConfig ?? exportConfig);
    const mobileColumns = columns.filter((c) => !c.hideOnMobile);
    const mobileActionColumns = mobileColumns.filter((c) => c.mobileHeaderAction);
    const mobileBodyColumns = mobileColumns.filter((c) => !c.mobileHeaderAction);

    const statusBlock = (message: React.ReactNode) => (
        <div className="py-8 text-center text-[13px] text-[#686868]">{message}</div>
    );

    return (
        <div className={className}>
            {(showToolbar || description) && (
                <div className={`mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between ${toolbarClassName}`}>
                    <div className="flex flex-1 flex-col gap-3">
                        {description && (
                            <div className="text-[13px] text-[#1e1e1e]">{description}</div>
                        )}
                        {filterConfig && (
                            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                                {filterConfig.fields.map((field) => (
                                    <React.Fragment key={field.key}>
                                        {/*
                                            `filterConfig.values`/`onChange` are typed against the
                                            caller's specific `F` here, but `renderFilterField` is a
                                            shared helper typed against the widened
                                            `Record<string, any>` shape (see note above the toolbar
                                            sub-components). The cast is safe: at runtime `F` is
                                            always a plain object, and `renderFilterField` only ever
                                            reads/writes by string key.
                                        */}
                                        {renderFilterField(
                                            field,
                                            filterConfig.values as Record<string, any>,
                                            filterConfig.onChange as (values: Record<string, any>) => void
                                        )}
                                    </React.Fragment>
                                ))}
                            </div>
                        )}
                    </div>

                    {exportConfig && (
                        // Same reasoning as above: widen `F` to `any` for the shared
                        // `ExportMenu` helper; the public `exportConfig` prop stays
                        // strongly typed against `F` for consumers.
                        <ExportMenu
                            config={exportConfig as AppTableExportConfig<any>}
                            filterValues={(filterConfig?.values ?? {}) as Record<string, any>}
                        />
                    )}
                </div>
            )}

            {/* ---------------- Desktop / tablet: real table, sm and up ---------------- */}
            <div className="hidden overflow-x-auto sm:block min-h-[280px]">
                <table className="w-full text-left text-[13px] border-separate border-spacing-0">
                    <thead className="text-[#686868] bg-[#FAFAFA]">
                        <tr>
                            {showSerialNumber && (
                                <th className="py-3 pl-4 pr-4 border-y border-l border-[#E4E4E6] font-normal rounded-l-xl whitespace-nowrap">
                                    {serialNumberHeader}
                                </th>
                            )}
                            {columns.map((column, colIdx) => {
                                //styling to enable border radius on edges of table header
                                const isFirst = !showSerialNumber && colIdx === 0;
                                const isLast = colIdx === columns.length - 1;
                                return (
                                    <th
                                        key={column.key}
                                        className={`py-3 pr-4 border-y border-[#E4E4E6] font-normal whitespace-nowrap ${isFirst ? 'pl-4 border-l rounded-l-xl' : ''
                                            } ${isLast ? 'border-r rounded-r-xl' : ''} ${column.width ?? ''
                                            } ${column.headerClassName ?? ''}`}
                                    >
                                        {column.header}
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>
                    <tbody>
                    {(() => {
                        // 1. Loading State
                        if (isLoading) {
                            return (
                                <tr>
                                    <td colSpan={colSpan} className="py-8 text-center text-[#686868]">
                                        {loadingMessage}
                                    </td>
                                </tr>
                            );
                        }

                        // 2. Empty State
                        if (data.length === 0) {
                            return (
                                <tr>
                                    <td colSpan={colSpan} className="py-8 text-center text-[#686868]">
                                        {emptyMessage}
                                    </td>
                                </tr>
                            );
                        }

                        // 3. Data Rows Mapping
                        return data.map((row, idx) => {
                            const serialNumber = serialNumberOffset + idx + 1;
                            const computedRowClassName = typeof rowClassName === 'function' ? rowClassName(row, idx) : rowClassName;
                            const cursorClass = onRowClick ? 'cursor-pointer' : '';

                            return (
                                <tr
                                    key={rowKey(row, idx)}
                                    onClick={onRowClick ? () => onRowClick(row, idx) : undefined}
                                    className={`border-b border-[#efeff3] hover:bg-[#fafafa] ${cursorClass} ${computedRowClassName}`.trim()}
                                >
                                {showSerialNumber && (
                                    <td className="py-3 pl-4 pr-4 text-[#686868]">{serialNumber}</td>
                                )}
                                {columns.map((column) => (
                                    <td
                                    key={column.key}
                                    className={`py-3 pr-4 text-[#686868] ${column.cellClassName ?? ''}`.trim()}
                                    >
                                    {getCellContent(column, row, idx, serialNumber)}
                                    </td>
                                ))}
                                </tr>
                            );
                        });
                    })()}
                    </tbody>
                </table>
            </div>

            {/* ---------------- Mobile: stacked cards, below sm ---------------- */}
            <div className="sm:hidden">
                {(() => {
                    if (isLoading) return statusBlock(loadingMessage);
                    if (data.length === 0) return statusBlock(emptyMessage);

                    return (
                        <div className="flex flex-col gap-3">
                            {data.map((row, idx) => {
                                const serialNumber = serialNumberOffset + idx + 1;
                                const computedRowClassName = typeof rowClassName === 'function' ? rowClassName(row, idx) : rowClassName;
                                const cursorClass = onRowClick ? 'cursor-pointer active:bg-[#fafafa]' : '';
                                const showHeaderRow = showSerialNumber || mobileActionColumns.length > 0;

                                // Use <button> when clickable, otherwise fallback to standard <div>
                                const CardComponent = onRowClick ? 'button' : 'div';

                                return (
                                    <CardComponent
                                        key={rowKey(row, idx)}
                                        type={onRowClick ? 'button' : undefined}
                                        onClick={onRowClick ? () => onRowClick(row, idx) : undefined}
                                        className={`w-full text-left rounded-xl border border-[#e4e4e6] bg-white px-4 ${cursorClass} ${computedRowClassName}`.trim()}
                                    >
                                        {mobileCardRender ? (
                                            mobileCardRender(row, idx, serialNumber)
                                        ) : (
                                            <div className="divide-y divide-[#efeff3]">
                                                {showHeaderRow && (
                                                    <div className="flex items-center justify-between gap-3 py-3">
                                                        {showSerialNumber ? (
                                                            <span className="text-[13px] text-[#1e1e1e]">#{serialNumber}</span>
                                                        ) : (
                                                            <span />
                                                        )}
                                                        {mobileActionColumns.length > 0 && (
                                                            <div
                                                                className="flex items-center gap-2"
                                                                onClick={(e) => e.stopPropagation()}
                                                                onKeyDown={(e) => e.stopPropagation()}
                                                            >
                                                                {mobileActionColumns.map((column) => (
                                                                    <React.Fragment key={column.key}>
                                                                        {getCellContent(column, row, idx, serialNumber)}
                                                                    </React.Fragment>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                                {mobileBodyColumns.map((column) => (
                                                    <div key={column.key} className="flex items-baseline justify-between gap-3 py-3">
                                                        <span className="shrink-0 text-[13px] text-[#686868]">
                                                            {column.mobileLabel ?? column.header}
                                                        </span>
                                                        <span className={`text-right text-[13px] text-[#1e1e1e] ${column.cellClassName ?? ''}`.trim()}>
                                                            {getCellContent(column, row, idx, serialNumber)}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </CardComponent>
                                );
                            })}
                        </div>
                    );
                })()}
            </div>

            {pagination && (data.length > 0 || pagination.totalPages > 1) && (
                <div className="flex justify-center pt-2 pb-20">
                    <TablePagination
                        pageNumber={pagination.pageNumber}
                        totalPages={pagination.totalPages}
                        onPageChange={pagination.onPageChange}
                        variant={pagination.variant}
                        disabled={pagination.disabled ?? isLoading}
                        maxButtons={pagination.maxButtons}
                        showEllipsis={pagination.showEllipsis}
                        hideWhenSinglePage={pagination.hideWhenSinglePage}
                        className={pagination.className}
                    />
                </div>
            )}
        </div>
    );
}

export default AppTable;