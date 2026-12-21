import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { apiClient } from '@/services/api';
import { getCurrentIdToken } from '@/services/authService';
import { isFirebaseConfigured } from '@/services/firebase';

export type ExportFormat = 'excel' | 'pdf' | 'word';
export type ExportScope = 'complete' | 'house' | 'month' | 'year';
export type PdfReportType =
  | 'complete'
  | 'house'
  | 'tenant'
  | 'monthly'
  | 'payments'
  | 'advance'
  | 'summary';

const FORMAT_META: Record<
  ExportFormat,
  { ext: string; mimeType: string; uti: string; label: string }
> = {
  excel: {
    ext: 'xlsx',
    mimeType:
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    uti: 'org.openxmlformats.spreadsheetml.sheet',
    label: 'Excel Workbook',
  },
  pdf: {
    ext: 'pdf',
    mimeType: 'application/pdf',
    uti: 'com.adobe.pdf',
    label: 'PDF Report',
  },
  word: {
    ext: 'docx',
    mimeType:
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    uti: 'org.openxmlformats.wordprocessingml.document',
    label: 'Word Document',
  },
};

export async function downloadAndShareExport(params: {
  format: ExportFormat;
  scope: ExportScope;
  houseId?: string;
  month?: number;
  year?: number;
  reportType?: PdfReportType;
}): Promise<{ uri: string; filename: string; shared: boolean }> {
  const meta = FORMAT_META[params.format];
  const baseUrl = (apiClient.defaults.baseURL ?? '').replace(/\/+$/, '');
  if (!baseUrl) {
    throw new Error('Backend API URL is not configured.');
  }

  const query = new URLSearchParams();
  query.set('scope', params.scope);
  if (params.scope === 'house' && params.houseId) {
    query.set('houseId', params.houseId);
  }
  if (params.scope === 'month' && params.month && params.year) {
    query.set('month', String(params.month));
    query.set('year', String(params.year));
  }
  if (params.scope === 'year' && params.year) {
    query.set('year', String(params.year));
  }
  if (params.format === 'pdf' && params.reportType) {
    query.set('reportType', params.reportType);
  }

  const headers: Record<string, string> = {};
  if (isFirebaseConfigured) {
    const token = await getCurrentIdToken(true);
    if (!token) {
      throw new Error('Please sign in before exporting reports.');
    }
    headers.Authorization = `Bearer ${token}`;
  }

  const dateStamp = new Date().toISOString().slice(0, 10);
  const scopeSlug =
    params.scope === 'month' && params.month && params.year
      ? `${params.year}-${String(params.month).padStart(2, '0')}`
      : params.scope === 'year' && params.year
        ? `${params.year}`
        : params.scope === 'house'
          ? 'House'
          : 'Complete';

  const filename = `Rental_House_Manager_${scopeSlug}_${dateStamp}.${meta.ext}`;
  const url = `${baseUrl}/exports/${params.format}?${query.toString()}`;

  if (Platform.OS === 'web') {
    // Browsers cannot use expo-file-system / expo-sharing: fetch the file with
    // the Bearer token and trigger a normal browser download instead.
    const response = await fetch(url, { headers });
    if (!response.ok) {
      let message = `Export failed (${response.status}).`;
      try {
        const contentType = response.headers.get('content-type') ?? '';
        if (contentType.includes('application/json')) {
          const body = (await response.json()) as {
            error?: { message?: string };
          };
          if (body.error?.message) message = body.error.message;
        }
      } catch {
        // Keep the generic message when the error body is not JSON.
      }
      throw new Error(message);
    }

    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = filename;
    anchor.rel = 'noopener';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    return { uri: objectUrl, filename, shared: false };
  }

  const targetFile = new File(Paths.cache, filename);
  const downloaded = await File.downloadFileAsync(url, targetFile, {
    headers,
    idempotent: true,
  });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(downloaded.uri, {
      mimeType: meta.mimeType,
      dialogTitle: `Share ${meta.label}`,
      UTI: meta.uti,
    });
  }

  return { uri: downloaded.uri, filename, shared: canShare };
}
