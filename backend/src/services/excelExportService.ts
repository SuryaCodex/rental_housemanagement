import ExcelJS from 'exceljs';

import { ExportDataset } from './exportDataService';
import { getMonthName } from '../utils/dateUtils';
import { paiseToRupees, sumPaise } from '../utils/money';

const HEADER_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF0B1F3A' },
};

const TOTAL_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFE2E8F0' },
};

const ZEBRA_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFF8FAFC' },
};

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
};

const INR_FORMAT = '₹#,##0.00';

function styleHeaderAndSetup(
  sheet: ExcelJS.Worksheet,
  columnCount: number,
): void {
  const headerRow = sheet.getRow(1);
  headerRow.height = 24;
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
  headerRow.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };

  for (let col = 1; col <= columnCount; col += 1) {
    const cell = headerRow.getCell(col);
    cell.fill = HEADER_FILL;
    cell.border = THIN_BORDER;
  }

  // Freeze first row & enable AutoFilter on header row (Section 11)
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: columnCount },
  };
}

function styleDataRow(
  row: ExcelJS.Row,
  columnCount: number,
  isAlternate: boolean,
  currencyColumns: number[] = [],
): void {
  row.alignment = { vertical: 'middle', horizontal: 'left' };
  row.height = 20;
  for (let col = 1; col <= columnCount; col += 1) {
    const cell = row.getCell(col);
    cell.border = THIN_BORDER;
    if (isAlternate) {
      cell.fill = ZEBRA_FILL;
    }
    if (currencyColumns.includes(col)) {
      cell.numFmt = INR_FORMAT;
      cell.alignment = { vertical: 'middle', horizontal: 'right' };
    }
  }
}

function styleTotalRow(
  row: ExcelJS.Row,
  columnCount: number,
  currencyColumns: number[],
): void {
  row.height = 22;
  row.font = { bold: true, color: { argb: 'FF0B1F3A' }, size: 11 };
  for (let col = 1; col <= columnCount; col += 1) {
    const cell = row.getCell(col);
    cell.fill = TOTAL_FILL;
    cell.border = {
      top: { style: 'medium', color: { argb: 'FF0B1F3A' } },
      bottom: { style: 'double', color: { argb: 'FF0B1F3A' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };
    if (currencyColumns.includes(col)) {
      cell.numFmt = INR_FORMAT;
      cell.alignment = { vertical: 'middle', horizontal: 'right' };
    }
  }
}

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

/**
 * Generates an Excel (.xlsx) workbook with exactly SIX SEPARATE WORKSHEETS
 * following Section 11 of the Rental House Manager specification.
 *
 * Rules enforced:
 * - No merged data cells
 * - One record per row, one field per column
 * - Bold headers, frozen first row, AutoFilter enabled
 * - Exact paise-summed totals formatted as Indian Rupees (₹)
 */
export async function generateExcelWorkbook(
  dataset: ExportDataset,
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Rental House Manager';
  workbook.created = new Date(dataset.generatedAtIso);
  workbook.modified = new Date(dataset.generatedAtIso);

  /* ==================== WORKSHEET 1: HOUSE DETAILS ==================== */
  const s1 = workbook.addWorksheet('HOUSE DETAILS');
  s1.columns = [
    { header: 'House ID', key: 'houseCode', width: 12 },
    { header: 'House Name', key: 'houseName', width: 22 },
    { header: 'Location', key: 'location', width: 18 },
    { header: 'Complete Address', key: 'address', width: 34 },
    { header: 'Monthly Rent', key: 'monthlyRent', width: 16 },
    { header: 'Default Advance', key: 'defaultAdvance', width: 18 },
    { header: 'House Status', key: 'status', width: 14 },
    { header: 'Created Date', key: 'createdDate', width: 14 },
  ];
  styleHeaderAndSetup(s1, 8);

  dataset.houses.forEach((h, idx) => {
    const row = s1.addRow({
      houseCode: h.houseCode,
      houseName: h.houseName,
      location: h.location,
      address: h.address,
      monthlyRent: paiseToRupees(h.monthlyRentPaise),
      defaultAdvance: paiseToRupees(h.defaultAdvancePaise),
      status: h.status,
      createdDate: fmtDate(h.createdAt),
    });
    styleDataRow(row, 8, idx % 2 === 1, [5, 6]);
  });

  const s1Total = s1.addRow({
    houseCode: 'TOTAL',
    houseName: `${dataset.houses.length} Houses`,
    location: '',
    address: '',
    monthlyRent: paiseToRupees(
      sumPaise(dataset.houses.map((h) => h.monthlyRentPaise)),
    ),
    defaultAdvance: paiseToRupees(
      sumPaise(dataset.houses.map((h) => h.defaultAdvancePaise)),
    ),
    status: '',
    createdDate: '',
  });
  styleTotalRow(s1Total, 8, [5, 6]);

  /* ==================== WORKSHEET 2: TENANT DETAILS ==================== */
  const s2 = workbook.addWorksheet('TENANT DETAILS');
  s2.columns = [
    { header: 'Tenant ID', key: 'tenantCode', width: 12 },
    { header: 'Tenant Name', key: 'tenantName', width: 22 },
    { header: 'Mobile Number', key: 'mobile', width: 16 },
    { header: 'House ID', key: 'houseCode', width: 12 },
    { header: 'Joining Date', key: 'joiningDate', width: 14 },
    { header: 'Move Out Date', key: 'moveOutDate', width: 14 },
    { header: 'Agreed Monthly Rent', key: 'agreedRent', width: 20 },
    { header: 'Advance Paid', key: 'advancePaid', width: 16 },
    { header: 'Occupancy Status', key: 'status', width: 16 },
  ];
  styleHeaderAndSetup(s2, 9);

  dataset.tenants.forEach((t, idx) => {
    const row = s2.addRow({
      tenantCode: t.tenantCode,
      tenantName: t.fullName,
      mobile: t.mobile,
      houseCode: t.houseCode,
      joiningDate: fmtDate(t.joiningDate),
      moveOutDate: fmtDate(t.moveOutDate),
      agreedRent: paiseToRupees(t.agreedMonthlyRentPaise),
      advancePaid: paiseToRupees(t.advancePaidPaise),
      status: t.occupancyStatus,
    });
    styleDataRow(row, 9, idx % 2 === 1, [7, 8]);
  });

  const s2Total = s2.addRow({
    tenantCode: 'TOTAL',
    tenantName: `${dataset.tenants.length} Tenants`,
    mobile: '',
    houseCode: '',
    joiningDate: '',
    moveOutDate: '',
    agreedRent: paiseToRupees(
      sumPaise(dataset.tenants.map((t) => t.agreedMonthlyRentPaise)),
    ),
    advancePaid: paiseToRupees(
      sumPaise(dataset.tenants.map((t) => t.advancePaidPaise)),
    ),
    status: '',
  });
  styleTotalRow(s2Total, 9, [7, 8]);

  /* ==================== WORKSHEET 3: MONTHLY RENT RECORDS ==================== */
  const s3 = workbook.addWorksheet('MONTHLY RENT RECORDS');
  s3.columns = [
    { header: 'Rent Record ID', key: 'rentRecordCode', width: 16 },
    { header: 'House ID', key: 'houseCode', width: 12 },
    { header: 'Tenant ID', key: 'tenantCode', width: 12 },
    { header: 'Tenant Name', key: 'tenantName', width: 20 },
    { header: 'Rent Month', key: 'rentMonth', width: 14 },
    { header: 'Rent Year', key: 'rentYear', width: 11 },
    { header: 'Rent Due Date', key: 'dueDate', width: 14 },
    { header: 'Rent Amount', key: 'rentAmount', width: 16 },
    { header: 'Amount Paid', key: 'amountPaid', width: 16 },
    { header: 'Remaining Balance', key: 'remainingBalance', width: 18 },
    { header: 'Payment Status', key: 'paymentStatus', width: 16 },
  ];
  styleHeaderAndSetup(s3, 11);

  dataset.rentRecords.forEach((r, idx) => {
    const row = s3.addRow({
      rentRecordCode: r.rentRecordCode,
      houseCode: r.houseCode,
      tenantCode: r.tenantCode,
      tenantName: r.tenantName,
      rentMonth: getMonthName(r.rentMonth),
      rentYear: r.rentYear,
      dueDate: fmtDate(r.dueDate),
      rentAmount: paiseToRupees(r.rentAmountPaise),
      amountPaid: paiseToRupees(r.amountPaidPaise),
      remainingBalance: paiseToRupees(r.remainingBalancePaise),
      paymentStatus: r.paymentStatus,
    });
    styleDataRow(row, 11, idx % 2 === 1, [8, 9, 10]);
  });

  const s3Total = s3.addRow({
    rentRecordCode: 'TOTAL',
    houseCode: '',
    tenantCode: '',
    tenantName: `${dataset.rentRecords.length} Records`,
    rentMonth: '',
    rentYear: '',
    dueDate: '',
    rentAmount: paiseToRupees(
      sumPaise(dataset.rentRecords.map((r) => r.rentAmountPaise)),
    ),
    amountPaid: paiseToRupees(
      sumPaise(dataset.rentRecords.map((r) => r.amountPaidPaise)),
    ),
    remainingBalance: paiseToRupees(
      sumPaise(dataset.rentRecords.map((r) => r.remainingBalancePaise)),
    ),
    paymentStatus: '',
  });
  styleTotalRow(s3Total, 11, [8, 9, 10]);

  /* ==================== WORKSHEET 4: ADVANCE DETAILS ==================== */
  const s4 = workbook.addWorksheet('ADVANCE DETAILS');
  s4.columns = [
    { header: 'Transaction ID', key: 'transactionCode', width: 16 },
    { header: 'House ID', key: 'houseCode', width: 12 },
    { header: 'Tenant ID', key: 'tenantCode', width: 12 },
    { header: 'Tenant Name', key: 'tenantName', width: 20 },
    { header: 'Transaction Date', key: 'transactionDate', width: 16 },
    { header: 'Advance Received', key: 'advanceReceived', width: 18 },
    { header: 'Refund Amount', key: 'refundAmount', width: 16 },
    { header: 'Adjustment', key: 'adjustment', width: 16 },
    { header: 'Current Advance Balance', key: 'currentBalance', width: 22 },
  ];
  styleHeaderAndSetup(s4, 9);

  dataset.advances.forEach((a, idx) => {
    const row = s4.addRow({
      transactionCode: a.transactionCode,
      houseCode: a.houseCode,
      tenantCode: a.tenantCode,
      tenantName: a.tenantName,
      transactionDate: fmtDate(a.transactionDate),
      advanceReceived: paiseToRupees(a.advanceReceivedPaise),
      refundAmount: paiseToRupees(a.refundPaise),
      adjustment: paiseToRupees(a.adjustmentPaise),
      currentBalance: paiseToRupees(a.balanceAfterPaise),
    });
    styleDataRow(row, 9, idx % 2 === 1, [6, 7, 8, 9]);
  });

  const s4ReceivedPaise = sumPaise(
    dataset.advances.map((a) => a.advanceReceivedPaise),
  );
  const s4RefundPaise = sumPaise(dataset.advances.map((a) => a.refundPaise));
  const s4AdjustPaise = sumPaise(dataset.advances.map((a) => a.adjustmentPaise));

  const s4Total = s4.addRow({
    transactionCode: 'TOTAL',
    houseCode: '',
    tenantCode: '',
    tenantName: `${dataset.advances.length} Transactions`,
    transactionDate: '',
    advanceReceived: paiseToRupees(s4ReceivedPaise),
    refundAmount: paiseToRupees(s4RefundPaise),
    adjustment: paiseToRupees(s4AdjustPaise),
    currentBalance: paiseToRupees(
      s4ReceivedPaise - s4RefundPaise - s4AdjustPaise,
    ),
  });
  styleTotalRow(s4Total, 9, [6, 7, 8, 9]);

  /* ==================== WORKSHEET 5: PAYMENT HISTORY ==================== */
  const s5 = workbook.addWorksheet('PAYMENT HISTORY');
  s5.columns = [
    { header: 'Payment ID', key: 'paymentCode', width: 14 },
    { header: 'House ID', key: 'houseCode', width: 12 },
    { header: 'Tenant ID', key: 'tenantCode', width: 12 },
    { header: 'Tenant Name', key: 'tenantName', width: 20 },
    { header: 'Rent Month', key: 'rentMonth', width: 14 },
    { header: 'Rent Year', key: 'rentYear', width: 11 },
    { header: 'Payment Date', key: 'paymentDate', width: 14 },
    { header: 'Amount Received', key: 'amountReceived', width: 18 },
    { header: 'Payment Method', key: 'paymentMethod', width: 16 },
    { header: 'Reference Number', key: 'referenceNumber', width: 20 },
    { header: 'Notes', key: 'notes', width: 28 },
  ];
  styleHeaderAndSetup(s5, 11);

  dataset.payments.forEach((p, idx) => {
    const row = s5.addRow({
      paymentCode: p.paymentCode,
      houseCode: p.houseCode,
      tenantCode: p.tenantCode,
      tenantName: p.tenantName,
      rentMonth: getMonthName(p.rentMonth),
      rentYear: p.rentYear,
      paymentDate: fmtDate(p.paymentDate),
      amountReceived: paiseToRupees(p.amountReceivedPaise),
      paymentMethod: p.paymentMethod,
      referenceNumber: p.referenceNumber,
      notes: p.notes,
    });
    styleDataRow(row, 11, idx % 2 === 1, [8]);
  });

  const s5Total = s5.addRow({
    paymentCode: 'TOTAL',
    houseCode: '',
    tenantCode: '',
    tenantName: `${dataset.payments.length} Entries`,
    rentMonth: '',
    rentYear: '',
    paymentDate: '',
    amountReceived: paiseToRupees(dataset.grandTotals.totalPaymentsReceivedPaise),
    paymentMethod: '',
    referenceNumber: '',
    notes: '',
  });
  styleTotalRow(s5Total, 11, [8]);

  /* ==================== WORKSHEET 6: SUMMARY REPORT ==================== */
  const s6 = workbook.addWorksheet('SUMMARY REPORT');
  s6.columns = [
    { header: 'House ID', key: 'houseCode', width: 12 },
    { header: 'House Name', key: 'houseName', width: 22 },
    { header: 'Location', key: 'location', width: 18 },
    { header: 'Total Rent Expected', key: 'totalExpected', width: 20 },
    { header: 'Total Rent Collected', key: 'totalCollected', width: 20 },
    { header: 'Pending Rent', key: 'pendingRent', width: 16 },
    { header: 'Total Advance Held', key: 'totalAdvanceHeld', width: 20 },
    { header: 'House Status', key: 'houseStatus', width: 14 },
  ];
  styleHeaderAndSetup(s6, 8);

  dataset.summaryRows.forEach((sr, idx) => {
    const row = s6.addRow({
      houseCode: sr.houseCode,
      houseName: sr.houseName,
      location: sr.location,
      totalExpected: paiseToRupees(sr.totalRentExpectedPaise),
      totalCollected: paiseToRupees(sr.totalRentCollectedPaise),
      pendingRent: paiseToRupees(sr.pendingRentPaise),
      totalAdvanceHeld: paiseToRupees(sr.totalAdvanceHeldPaise),
      houseStatus: sr.houseStatus,
    });
    styleDataRow(row, 8, idx % 2 === 1, [4, 5, 6, 7]);
  });

  const s6Total = s6.addRow({
    houseCode: 'TOTAL',
    houseName: `${dataset.summaryRows.length} Houses`,
    location: '',
    totalExpected: paiseToRupees(dataset.grandTotals.totalRentExpectedPaise),
    totalCollected: paiseToRupees(dataset.grandTotals.totalRentCollectedPaise),
    pendingRent: paiseToRupees(dataset.grandTotals.pendingRentPaise),
    totalAdvanceHeld: paiseToRupees(dataset.grandTotals.totalAdvanceHeldPaise),
    houseStatus: '',
  });
  styleTotalRow(s6Total, 8, [4, 5, 6, 7]);

  const raw = await workbook.xlsx.writeBuffer();
  return Buffer.from(raw);
}
