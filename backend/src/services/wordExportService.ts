import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';

import { ExportDataset } from './exportDataService';
import { getMonthName } from '../utils/dateUtils';
import { formatINRFromPaise } from '../utils/money';

const NAVY_HEX = '0B1F3A';
const LIGHT_HEX = 'F1F5F9';
const BORDER_HEX = 'CBD5E1';

const TABLE_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 1, color: BORDER_HEX },
  bottom: { style: BorderStyle.SINGLE, size: 1, color: BORDER_HEX },
  left: { style: BorderStyle.SINGLE, size: 1, color: BORDER_HEX },
  right: { style: BorderStyle.SINGLE, size: 1, color: BORDER_HEX },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: BORDER_HEX },
  insideVertical: { style: BorderStyle.SINGLE, size: 1, color: BORDER_HEX },
};

function makeCell(
  text: string,
  options?: { bold?: boolean; header?: boolean; right?: boolean; shaded?: boolean },
): TableCell {
  const fill = options?.header ? NAVY_HEX : options?.shaded ? LIGHT_HEX : undefined;
  return new TableCell({
    shading: fill ? { type: ShadingType.CLEAR, fill } : undefined,
    margins: { top: 80, bottom: 80, left: 100, right: 100 },
    children: [
      new Paragraph({
        alignment: options?.right ? AlignmentType.RIGHT : AlignmentType.LEFT,
        children: [
          new TextRun({
            text,
            bold: Boolean(options?.bold || options?.header),
            color: options?.header ? 'FFFFFF' : '0F172A',
            size: 18,
          }),
        ],
      }),
    ],
  });
}

function buildSectionTable(
  heading: string,
  headers: string[],
  rows: string[][],
  rightAlignCols: number[] = [],
): (Paragraph | Table)[] {
  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map((h, i) =>
      makeCell(h, { header: true, right: rightAlignCols.includes(i) }),
    ),
  });

  const bodyRows =
    rows.length === 0
      ? [
          new TableRow({
            children: headers.map((_, i) =>
              makeCell(i === 0 ? 'No records' : ''),
            ),
          }),
        ]
      : rows.map(
          (row, rIdx) =>
            new TableRow({
              children: row.map((cell, i) =>
                makeCell(cell, {
                  shaded: rIdx % 2 === 1,
                  right: rightAlignCols.includes(i),
                }),
              ),
            }),
        );

  return [
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 280, after: 120 },
      children: [new TextRun({ text: heading, bold: true, color: NAVY_HEX, size: 26 })],
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: TABLE_BORDERS,
      rows: [headerRow, ...bodyRows],
    }),
  ];
}

/**
 * Generates a formatted Word (.docx) report using the docx package.
 */
export async function generateWordDocument(
  dataset: ExportDataset,
): Promise<Buffer> {
  const children: (Paragraph | Table)[] = [
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: 'RENTAL HOUSE MANAGER',
          bold: true,
          color: NAVY_HEX,
          size: 36,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 60 },
      children: [new TextRun({ text: dataset.subtitle, bold: true, size: 22 })],
    }),
    new Paragraph({
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: `Generated Date: ${dataset.generatedAtIso.slice(0, 10)}`,
          color: '475569',
          size: 20,
        }),
      ],
    }),
    ...buildSectionTable(
      'Financial Summary',
      ['Metric', 'Amount'],
      [
        ['Total Rent Expected', formatINRFromPaise(dataset.grandTotals.totalRentExpectedPaise)],
        ['Total Rent Collected', formatINRFromPaise(dataset.grandTotals.totalRentCollectedPaise)],
        ['Pending Rent Balance', formatINRFromPaise(dataset.grandTotals.pendingRentPaise)],
        ['Total Advance Deposits Held', formatINRFromPaise(dataset.grandTotals.totalAdvanceHeldPaise)],
        ['Total Payments Received (Ledger)', formatINRFromPaise(dataset.grandTotals.totalPaymentsReceivedPaise)],
      ],
      [1],
    ),
    ...buildSectionTable(
      'House Details',
      ['House ID', 'House Name', 'Location', 'Address', 'Monthly Rent', 'Default Advance', 'Status'],
      dataset.houses.map((h) => [
        h.houseCode,
        h.houseName,
        h.location,
        h.address,
        formatINRFromPaise(h.monthlyRentPaise),
        formatINRFromPaise(h.defaultAdvancePaise),
        h.status,
      ]),
      [4, 5],
    ),
    ...buildSectionTable(
      'Tenant Details',
      ['Tenant ID', 'Name', 'Mobile', 'House ID', 'Joining Date', 'Move Out Date', 'Agreed Rent', 'Status'],
      dataset.tenants.map((t) => [
        t.tenantCode,
        t.fullName,
        t.mobile,
        t.houseCode,
        t.joiningDate.slice(0, 10),
        t.moveOutDate ? t.moveOutDate.slice(0, 10) : '—',
        formatINRFromPaise(t.agreedMonthlyRentPaise),
        t.occupancyStatus,
      ]),
      [6],
    ),
    ...buildSectionTable(
      'Monthly Rent Records',
      ['Record ID', 'House', 'Tenant', 'Month', 'Year', 'Rent', 'Paid', 'Balance', 'Status'],
      dataset.rentRecords.map((r) => [
        r.rentRecordCode,
        r.houseCode,
        r.tenantName,
        getMonthName(r.rentMonth),
        String(r.rentYear),
        formatINRFromPaise(r.rentAmountPaise),
        formatINRFromPaise(r.amountPaidPaise),
        formatINRFromPaise(r.remainingBalancePaise),
        r.paymentStatus,
      ]),
      [5, 6, 7],
    ),
    ...buildSectionTable(
      'Advance Deposit Details',
      ['Transaction ID', 'House', 'Tenant', 'Date', 'Received', 'Refund', 'Adjustment', 'Balance'],
      dataset.advances.map((a) => [
        a.transactionCode,
        a.houseCode,
        a.tenantName,
        a.transactionDate.slice(0, 10),
        formatINRFromPaise(a.advanceReceivedPaise),
        formatINRFromPaise(a.refundPaise),
        formatINRFromPaise(a.adjustmentPaise),
        formatINRFromPaise(a.balanceAfterPaise),
      ]),
      [4, 5, 6, 7],
    ),
    ...buildSectionTable(
      'Payment History',
      ['Payment ID', 'House', 'Tenant', 'Rent Month', 'Payment Date', 'Amount', 'Method', 'Reference'],
      dataset.payments.map((p) => [
        p.paymentCode,
        p.houseCode,
        p.tenantName,
        `${getMonthName(p.rentMonth).slice(0, 3)} ${p.rentYear}`,
        p.paymentDate.slice(0, 10),
        formatINRFromPaise(p.amountReceivedPaise),
        p.paymentMethod,
        p.referenceNumber || '—',
      ]),
      [5],
    ),
  ];

  const doc = new Document({
    creator: 'Rental House Manager',
    title: `Rental House Manager - ${dataset.subtitle}`,
    sections: [
      {
        properties: {
          page: {
            margin: { top: 720, right: 600, bottom: 720, left: 600 },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}
