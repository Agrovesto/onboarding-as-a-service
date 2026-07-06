import type { AxiosResponse } from 'axios';
import { saveAs } from 'file-saver';

/**
 * Extracts the filename from a `Content-Disposition` response header.
 *
 * Handles both the plain `filename=` and RFC 5987 `filename*=` forms.
 *
 * @param contentDisposition - Raw `Content-Disposition` header value (may be undefined).
 * @returns The parsed filename, or null when none is present.
 */
export const parseContentDispositionFilename = (
  contentDisposition: string | undefined | null,
): string | null => {
  if (!contentDisposition) return null;

  const utf8Match = /filename\*=(?:UTF-8'')?([^;]+)/i.exec(contentDisposition);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].replace(/(^["']|["']$)/g, '').trim());
    } catch {
      return utf8Match[1].replace(/(^["']|["']$)/g, '').trim();
    }
  }

  const asciiMatch = /filename=([^;]+)/i.exec(contentDisposition);
  if (asciiMatch?.[1]) {
    return asciiMatch[1].replace(/(^["']|["']$)/g, '').trim();
  }

  return null;
};

/**
 * Triggers a browser download for a binary (blob) Axios response, using the
 * server-provided `Content-Disposition` filename when available.
 *
 * Side effects: creates a temporary object URL and invokes a file download.
 *
 * @param response - Axios response whose `data` is a `Blob`.
 * @param fallbackFilename - Filename used when the response has no `Content-Disposition`.
 */
export const downloadFileFromResponse = (
  response: AxiosResponse<Blob>,
  fallbackFilename: string,
): void => {
  const headerFilename = parseContentDispositionFilename(
    (response.headers['content-disposition'] ??
      response.headers['Content-Disposition']) as string | undefined,
  );
  saveAs(response.data, headerFilename ?? fallbackFilename);
};
