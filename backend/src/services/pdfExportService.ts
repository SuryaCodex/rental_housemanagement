import PDFDocument from 'pdfkit';

import { ExportDataset } from './exportDataService';
import { getMonthName } from '../utils/dateUtils';
import { paiseToRupees } from '../utils/money';
import { PdfReportType } from '../validators/exportValidator';

const NAVY = '#0B1F3A';
const SLATE = '#475569';
const BORDER = '#CBD5E1';
const ZEBRA = '#F8FAFC';

function formatRs(paise: number): string {
  // Helvetica built-in font in PDFKit does not contain the Unicode ₹ glyph;
  // use "Rs." so text always renders cleanly on every Android PDF viewer.
  const rupees = paiseToRupees(paise);
  return `Rs. ${rupees.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function drawTable(
  doc: PDFKit.PDFDocument,
  title: string,
  headers: string[],
  colWidths: number[],
  rows: string[][],
  rightAlignCols: number[] = [],
) {
  const startX = doc.page.margins.left;
  const pageBottom = doc.page.height - doc.page.margins.bottom - 24;
  const totalWidth = colWidths.reduce((a, b) => a + b, 0);

  if (doc.y + 52 > pageBottom) {
    doc.addPage();
  }

  doc.moveDown(0.6);
  doc.font('Helvetica-Bold').fontSize(12).fillColor(NAVY).text(title, startX);
  doc.moveDown(0.35);

  const drawHeaderRow = () => {
    const y = doc.y;
    doc.rect(startX, y, totalWidth, 20).fill(NAVY);
    let x = startX;
    doc.font('Helvetica-Bold').fontSize(7.5).fillColor('#FFFFFF');
    headers.forEach((h, i) => {
      doc.text(h, x + 4, y + 6, {
        width: colWidths[i] - 8,
        align: rightAlignCols.includes(i) ? 'right' : 'left',
        lineBreak: false,
        ellipsis: true,
      });
      x += colWidths[i];
    });
    doc.y = y + 20;
  };

  drawHeaderRow();

  if (rows.length === 0) {
    const y = doc.y;
    doc.rect(startX, y, totalWidth, 18).stroke(BORDER);
    doc
      .font('Helvetica-Oblique')
      .fontSize(8)
      .fillColor(SLATE)
      .text('No records available for this section.', startX + 6, y + 5, {
        width: totalWidth - 12,
      });
    doc.y = y + 18;
    return;
  }

  rows.forEach((cells, rIdx) => {
    if (doc.y + 18 > pageBottom) {
      doc.addPage();
      drawHeaderRow();
    }
    const y = doc.y;
    if (rIdx % 2 === 1) {
      doc.rect(startX, y, totalWidth, 17).fill(ZEBRA);
    }
    doc
      .moveTo(startX, y + 17)
      .lineTo(startX + totalWidth, y + 17)
      .strokeColor(BORDER)
      .lineWidth(0.5)
      .stroke();

    let x = startX;
    doc.font('Helvetica').fontSize(7.2).fillColor('#0F172A');
    cells.forEach((cell, i) => {
      doc.text(cell ?? '', x + 4, y + 4.5, {
        width: colWidths[i] - 8,
        align: rightAlignCols.includes(i) ? 'right' : 'left',
        lineBreak: false,
        ellipsis: true,
      });
      x += colWidths[i];
    });
    doc.y = y + 17;
  });

  doc.moveDown(0.5);
}

/**
 * Generates a formatted A4 PDF report using PDFKit with structured tables,
 * financial totals, generated date, and page numbers (Page X of Y).
 */
export async function generatePdfReport(
  dataset: ExportDataset,
  reportType: PdfReportType = 'complete',
): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 36,
      bufferPages: true,
      info: {
        Title: `Rental House Manager - ${dataset.subtitle}`,
        Author: 'Rental House Manager',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('error', reject);
    doc.on('end', () => resolve(Buffer.concat(chunks)));

    const usableWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right; // ~523pt

    // Title Banner
    doc
      .rect(doc.page.margins.left, doc.y, usableWidth, 58)
      .fill(NAVY);

    const bannerY = doc.y;
    doc
      .font('Helvetica-Bold')
      .fontSize(18)
      .fillColor('#FFFFFF')
      .text('RENTAL HOUSE MANAGER', doc.page.margins.left + 14, bannerY + 12);
    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor('#CBD5E1')
      .text(dataset.subtitle, doc.page.margins.left + 14, bannerY + 35, {
        width: usableWidth - 140,
        ellipsis: true,
      });
    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor('#CBD5E1')
      .text(
        `Generated: ${dataset.generatedAtIso.slice(0, 10)}`,
        doc.page.margins.left,
        bannerY + 36,
        { width: usableWidth - 14, align: 'right' },
      );
    doc.y = bannerY + 68;

    // Financial Totals Strip
    const boxW = (usableWidth - 18) / 4;
    const totalsY = doc.y;
    const summaryBoxes = [
      { label: 'Rent Expected', value: formatRs(dataset.grandTotals.totalRentExpectedPaise) },
      { label: 'Rent Collected', value: formatRs(dataset.grandTotals.totalRentCollectedPaise) },
      { label: 'Pending Rent', value: formatRs(dataset.grandTotals.pendingRentPaise) },
      { label: 'Advance Held', value: formatRs(dataset.grandTotals.totalAdvanceHeldPaise) },
    ];
    summaryBoxes.forEach((box, idx) => {
      const x = doc.page.margins.left + idx * (boxW + 6);
      doc.rect(x, totalsY, boxW, 42).fillAndStroke('#F1F5F9', BORDER);
      doc
        .font('Helvetica-Bold')
        .fontSize(7)
        .fillColor(SLATE)
        .text(box.label.toUpperCase(), x + 8, totalsY + 8, { width: boxW - 16 });
      doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .fillColor(NAVY)
        .text(box.value, x + 8, totalsY + 21, { width: boxW - 16, lineBreak: false });
    });
    doc.y = totalsY + 52;

    const includeAll = reportType === 'complete';

    if (includeAll || reportType === 'summary' || reportType === 'house') {
      drawTable(
        doc,
        'Summary Report (By House)',
        ['House ID', 'House Name', 'Location', 'Expected', 'Collected', 'Pending', 'Advance Held', 'Status'],
        [48, 78, 62, 70, 70, 68, 75, 52],
        dataset.summaryRows.map((s) => [
          s.houseCode,
          s.houseName,
          s.location,
          formatRs(s.totalRentExpectedPaise),
          formatRs(s.totalRentCollectedPaise),
          formatRs(s.pendingRentPaise),
          formatRs(s.totalAdvanceHeldPaise),
          s.houseStatus,
        ]),
        [3, 4, 5, 6],
      );
    }

    if (includeAll || reportType === 'house') {
      drawTable(
        doc,
        'House Details',
        ['House ID', 'House Name', 'Location', 'Complete Address', 'Monthly Rent', 'Default Adv.', 'Status'],
        [48, 76, 62, 137, 74, 74, 52],
        dataset.houses.map((h) => [
          h.houseCode,
          h.houseName,
          h.location,
          h.address,
          formatRs(h.monthlyRentPaise),
          formatRs(h.defaultAdvancePaise),
          h.status,
        ]),
        [4, 5],
      );
    }

    if (includeAll || reportType === 'tenant') {
      drawTable(
        doc,
        'Tenant Details',
        ['Tenant ID', 'Name', 'Mobile', 'House ID', 'Joined', 'Moved Out', 'Rent', 'Status'],
        [52, 88, 68, 48, 56, 56, 75, 80],
        dataset.tenants.map((t) => [
          t.tenantCode,
          t.fullName,
          t.mobile,
          t.houseCode,
          t.joiningDate.slice(0, 10),
          t.moveOutDate ? t.moveOutDate.slice(0, 10) : '-',
          formatRs(t.agreedMonthlyRentPaise),
          t.occupancyStatus,
        ]),
        [6],
      );
    }

    if (includeAll || reportType === 'monthly') {
      drawTable(
        doc,
        'Monthly Rent Records',
        ['Record ID', 'House', 'Tenant', 'Month/Year', 'Due Date', 'Rent', 'Paid', 'Balance', 'Status'],
        [54, 42, 74, 62, 54, 60, 60, 60, 57],
        dataset.rentRecords.map((r) => [
          r.rentRecordCode,
          r.houseCode,
          r.tenantName,
          `${getMonthName(r.rentMonth).slice(0, 3)} ${r.rentYear}`,
          r.dueDate.slice(0, 10),
          formatRs(r.rentAmountPaise),
          formatRs(r.amountPaidPaise),
          formatRs(r.remainingBalancePaise),
          r.paymentStatus,
        ]),
        [5, 6, 7],
      );
    }

    if (includeAll || reportType === 'advance') {
      drawTable(
        doc,
        'Advance Deposit Transactions',
        ['Txn ID', 'House', 'Tenant', 'Date', 'Type', 'Received', 'Refund/Adj.', 'Balance'],
        [52, 42, 74, 54, 78, 74, 74, 75],
        dataset.advances.map((a) => [
          a.transactionCode,
          a.houseCode,
          a.tenantName,
          a.transactionDate.slice(0, 10),
          a.type,
          formatRs(a.advanceReceivedPaise),
          formatRs(a.refundPaise + a.adjustmentPaise),
          formatRs(a.balanceAfterPaise),
        ]),
        [5, 6, 7],
      );
    }

    if (includeAll || reportType === 'payments') {
      drawTable(
        doc,
        'Payment History',
        ['Pay ID', 'House', 'Tenant', 'For Month', 'Paid Date', 'Amount', 'Method', 'Reference'],
        [50, 40, 74, 60, 56, 75, 68, 100],
        dataset.payments.map((p) => [
          p.paymentCode,
          p.houseCode,
          p.tenantName,
          `${getMonthName(p.rentMonth).slice(0, 3)} ${p.rentYear}`,
          p.paymentDate.slice(0, 10),
          formatRs(p.amountReceivedPaise),
          p.paymentMethod,
          p.referenceNumber || '-',
        ]),
        [5],
      );
    }

    // Add page numbers across all generated pages
    const pageRange = doc.bufferedPageRange();
    for (let i = 0; i < pageRange.count; i += 1) {
      doc.switchToPage(pageRange.start + i);
      doc
        .font('Helvetica')
        .fontSize(8)
        .fillColor(SLATE)
        .text(
          `Page ${i + 1} of ${pageRange.count}  |  Rental House Manager`,
          doc.page.margins.left,
          doc.page.height - 26,
          { width: usableWidth, align: 'center', lineBreak: false },
        );
    }

    doc.end();
  });
}
