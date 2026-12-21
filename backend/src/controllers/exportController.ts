import { NextFunction, Request, Response } from 'express';

import { generateExcelWorkbook } from '../services/excelExportService';
import { fetchExportDataset } from '../services/exportDataService';
import { generatePdfReport } from '../services/pdfExportService';
import { generateWordDocument } from '../services/wordExportService';
import { HttpError } from '../utils/httpError';
import { ExportQuery } from '../validators/exportValidator';

function buildFileSlug(query: ExportQuery): string {
  const dateStamp = new Date().toISOString().slice(0, 10);
  if (query.scope === 'month' && query.month && query.year) {
    return `Rental_House_Manager_${query.year}-${String(query.month).padStart(2, '0')}`;
  }
  if (query.scope === 'year' && query.year) {
    return `Rental_House_Manager_${query.year}`;
  }
  if (query.scope === 'house' && query.houseId) {
    return `Rental_House_Manager_House_${dateStamp}`;
  }
  return `Rental_House_Manager_Complete_${dateStamp}`;
}

export async function exportExcelController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const query = req.query as unknown as ExportQuery;
    const dataset = await fetchExportDataset(req.auth.uid, query);
    const buffer = await generateExcelWorkbook(dataset);
    const filename = `${buildFileSlug(query)}.xlsx`;

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', String(buffer.length));
    res.status(200).send(buffer);
  } catch (err) {
    next(err);
  }
}

export async function exportPdfController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const query = req.query as unknown as ExportQuery;
    const dataset = await fetchExportDataset(req.auth.uid, query);
    const buffer = await generatePdfReport(
      dataset,
      query.reportType ?? 'complete',
    );
    const filename = `${buildFileSlug(query)}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', String(buffer.length));
    res.status(200).send(buffer);
  } catch (err) {
    next(err);
  }
}

export async function exportWordController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const query = req.query as unknown as ExportQuery;
    const dataset = await fetchExportDataset(req.auth.uid, query);
    const buffer = await generateWordDocument(dataset);
    const filename = `${buildFileSlug(query)}.docx`;

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', String(buffer.length));
    res.status(200).send(buffer);
  } catch (err) {
    next(err);
  }
}
