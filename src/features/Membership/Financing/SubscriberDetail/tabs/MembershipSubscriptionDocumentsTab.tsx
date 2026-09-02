import { Download, Loader2 } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import { File_Icon } from '@/assets/images';
import { useAppSelector } from '@/hooks';
import { getSubscriptionDocumentsForInputFinancing } from '@/services/organization/input-financing/inputfinancing.service';
import type { SubscriptionDocumentItem } from '@/services/organization/input-financing/inputfinancing.service.types';
import { selectCurrentLoggedInUserRole } from '@/states/slices/authReducer';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

export interface MembershipSubscriptionDocumentsTabProps {
  /** Organization business code for the documents request. */
  businessCode: string;
  /** Active organization code for scoped APIs. */
  organizationCode: string;
  /** Subscription whose documents should be listed. */
  subscriptionId: number;
}

/**
 * Formats an optional document size for display under the file name.
 *
 * @param fileSize - Size from the API as bytes (number) or a preformatted string.
 * @returns Display string such as `2mb`, or null when size is unavailable.
 */
const formatDocumentFileSize = (fileSize: number | string | null | undefined): string | null => {
  if (fileSize == null) return null;
  if (typeof fileSize === 'string') {
    const trimmed = fileSize.trim();
    return trimmed === '' ? null : trimmed;
  }
  if (!Number.isFinite(fileSize) || fileSize < 0) return null;
  if (fileSize < 1024) return `${fileSize}b`;
  if (fileSize < 1024 * 1024) return `${(fileSize / 1024).toFixed(0)}kb`;
  return `${(fileSize / (1024 * 1024)).toFixed(0)}mb`;
};

/**
 * Triggers a browser download for a given file URL/name, wrapped in a toast
 * so the user gets loading/success/error feedback.
 *
 * @param fileUrl - Direct URL of the file to download.
 * @param fileName - Name to save the downloaded file as.
 */
const downloadDocument = async (fileUrl: string, fileName: string): Promise<void> => {
  await toast.promise(
    (async () => {
      const response = await fetch(fileUrl);
      if (!response.ok) {
        throw new Error('Download failed');
      }
      const blob = await response.blob();
      const objectUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = fileName || 'document';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(objectUrl);
    })(),
    {
      loading: 'Downloading…',
      success: 'Download complete',
      error: 'Unable to download file',
    },
  );
};

/**
 * Agent POV uploaded-documents section for pending/paid commitment.
 * Matches Figma: header card with horizontal file chips (no table, no View action).
 */
const MembershipSubscriptionDocumentsTab: React.FC<MembershipSubscriptionDocumentsTabProps> = ({
  businessCode,
  organizationCode,
  subscriptionId,
}) => {
  const currentLoggedInUserRole: string = useAppSelector(selectCurrentLoggedInUserRole);
  const [documents, setDocuments] = useState<SubscriptionDocumentItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadDocuments = useCallback(async (): Promise<void> => {
    if (
      !businessCode ||
      !organizationCode ||
      !Number.isFinite(subscriptionId) ||
      subscriptionId <= 0
    ) {
      setDocuments([]);
      setLoading(false);
      setError('Invalid subscription.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await getSubscriptionDocumentsForInputFinancing(
        { businessCode, organizationCode, currentLoggedInUserRole },
        subscriptionId,
      );
      if (!response.succeeded) {
        setDocuments([]);
        setError(response.message || 'Unable to load documents.');
        return;
      }
      setDocuments(Array.isArray(response.data) ? response.data : []);
    } catch (fetchError) {
      setDocuments([]);
      setError(getApiErrorMessage(fetchError, 'Unable to load documents.'));
    } finally {
      setLoading(false);
    }
  }, [businessCode, organizationCode, currentLoggedInUserRole, subscriptionId]);

  useEffect(() => {
    void loadDocuments();
  }, [loadDocuments]);

  const handleDownloadClick = useCallback(
    (documentItem: SubscriptionDocumentItem) => (event: React.MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      const fileUrl = documentItem.filePath;
      if (!fileUrl) {
        toast.error('File is unavailable for download');
        return;
      }
      void downloadDocument(fileUrl, documentItem.fileName || 'document');
    },
    [],
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 p-8 text-[13px] text-[#686868]">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading documents…
      </div>
    );
  }

  if (error != null) {
    return (
      <div className="p-4">
        <p className="rounded-[12px] border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13px] text-[#b91c1c]">
          {error}
        </p>
      </div>
    );
  }

  return (
    <div className="p-4">
      <div className="overflow-hidden rounded-[16px] border border-[#e4e4e6] bg-white">
        <div className="border-b border-[#e4e4e6] bg-[#f8f8f8] px-4 py-3">
          <h2 className="text-[13px] font-medium text-[#989898]">Uploaded Documents</h2>
        </div>

        <div className="px-4 py-5">
          {documents.length === 0 ? (
            <p className="text-[13px] text-[#686868]">No documents found.</p>
          ) : (
            <div className="flex flex-wrap gap-x-10 gap-y-6">
              {documents.map((documentItem) => {
                const sizeLabel = formatDocumentFileSize(documentItem.fileSize);
                return (
                  <div key={documentItem.id} className="min-w-0">
                    <p className="mb-1 text-[16px] text-[#686868]">File</p>
                    <div className="inline-flex max-w-[220px] items-center gap-3 rounded-[8px] border border-[#efeff3] bg-white p-2">
                      <img src={File_Icon} alt="" className="h-7 w-6 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p
                          className="truncate text-[14px] font-medium text-[#1e1e1e]"
                          title={documentItem.fileName}
                        >
                          {documentItem.fileName || '—'}
                        </p>
                        {sizeLabel != null ? (
                          <p className="text-[12px] text-[#686868]">{sizeLabel}</p>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={handleDownloadClick(documentItem)}
                        className="shrink-0 rounded p-1 text-[#686868] hover:bg-[#f2f2f2] hover:text-[#1e1e1e]"
                        aria-label={`Download ${documentItem.fileName || 'file'}`}
                      >
                        <Download className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MembershipSubscriptionDocumentsTab;