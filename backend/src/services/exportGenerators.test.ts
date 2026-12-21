import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';

import { generateExcelWorkbook } from './excelExportService';
import { buildExportDatasetFromRecords } from './exportDataService';
import { generatePdfReport } from './pdfExportService';
import { generateWordDocument } from './wordExportService';

function createFixtureDataset() {
  return buildExportDatasetFromRecords({
    generatedAtIso: '2026-02-10T10:00:00.000Z',
    query: { scope: 'complete' },
    houses: [
      {
        id: 'h1',
        userId: 'u1',
        houseCode: 'H001',
        houseName: 'House A',
        location: 'Chennai',
        address: 'Anna Nagar, Chennai 600040',
        monthlyRentPaise: 800000,
        monthlyRent: 8000,
        defaultAdvancePaise: 5000000,
        defaultAdvance: 50000,
        rooms: 2,
        description: 'Ground floor',
        status: 'Occupied',
        activeTenancyId: 'ten1',
        activeTenantId: 't1',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        archivedAt: null,
      },
      {
        id: 'h2',
        userId: 'u1',
        houseCode: 'H002',
        houseName: 'House B',
        location: 'Coimbatore',
        address: 'RS Puram, Coimbatore',
        monthlyRentPaise: 1000000,
        monthlyRent: 10000,
        defaultAdvancePaise: 6000000,
        defaultAdvance: 60000,
        rooms: 3,
        description: 'First floor',
        status: 'Vacant',
        activeTenancyId: null,
        activeTenantId: null,
        createdAt: '2026-01-02T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
        archivedAt: null,
      },
    ],
    tenants: [
      {
        id: 't1',
        userId: 'u1',
        tenantCode: 'T001',
        fullName: 'Arun',
        mobile: '9876543210',
        email: 'arun@example.com',
        houseId: 'h1',
        houseCode: 'H001',
        houseName: 'House A',
        activeTenancyId: 'ten1',
        joiningDate: '2026-01-01',
        moveOutDate: null,
        agreedMonthlyRentPaise: 800000,
        agreedMonthlyRent: 8000,
        advancePaidPaise: 5000000,
        advancePaid: 50000,
        occupancyStatus: 'Active',
        notes: 'Family',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    rentRecords: [
      {
        id: 'r1',
        rentRecordCode: 'RENT-001',
        userId: 'u1',
        houseId: 'h1',
        houseCode: 'H001',
        houseName: 'House A',
        tenantId: 't1',
        tenantCode: 'T001',
        tenantName: 'Arun',
        tenancyId: 'ten1',
        rentMonth: 1,
        rentYear: 2026,
        dueDate: '2026-01-05',
        rentAmountPaise: 800000,
        rentAmount: 8000,
        amountPaidPaise: 500000,
        amountPaid: 5000,
        remainingBalancePaise: 300000,
        remainingBalance: 3000,
        paymentStatus: 'Partially Paid',
        notes: '',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-02-02T00:00:00.000Z',
      },
    ],
    advances: [
      {
        id: 'a1',
        transactionCode: 'ADV-001',
        userId: 'u1',
        houseId: 'h1',
        houseCode: 'H001',
        houseName: 'House A',
        tenantId: 't1',
        tenantCode: 'T001',
        tenantName: 'Arun',
        tenancyId: 'ten1',
        transactionDate: '2026-01-01',
        type: 'Initial Advance',
        advanceReceivedPaise: 5000000,
        advanceReceived: 50000,
        refundPaise: 0,
        refund: 0,
        adjustmentPaise: 0,
        adjustment: 0,
        balanceAfterPaise: 5000000,
        balanceAfter: 50000,
        notes: 'Initial deposit',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    payments: [
      {
        id: 'p1',
        paymentCode: 'PAY-001',
        userId: 'u1',
        rentRecordId: 'r1',
        rentRecordCode: 'RENT-001',
        tenancyId: 'ten1',
        houseId: 'h1',
        houseCode: 'H001',
        houseName: 'House A',
        tenantId: 't1',
        tenantCode: 'T001',
        tenantName: 'Arun',
        rentMonth: 1,
        rentYear: 2026,
        paymentDate: '2026-02-02', // February payment allocated to January rent
        amountReceivedPaise: 500000,
        amountReceived: 5000,
        paymentMethod: 'UPI',
        referenceNumber: 'UPI123456',
        notes: 'Partial payment',
        entryType: 'Payment',
        reversesPaymentId: null,
        isReversed: false,
        createdAt: '2026-02-02T00:00:00.000Z',
      },
    ],
  });
}

test('ExcelJS generates 6 exact worksheets with accurate headers and totals', async () => {
  const dataset = createFixtureDataset();
  const buffer = await generateExcelWorkbook(dataset);
  assert.ok(buffer.length > 1000, 'Excel buffer should be non-empty');

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer as unknown as ArrayBuffer);

  const sheetNames = wb.worksheets.map((ws) => ws.name);
  assert.deepEqual(sheetNames, [
    'HOUSE DETAILS',
    'TENANT DETAILS',
    'MONTHLY RENT RECORDS',
    'ADVANCE DETAILS',
    'PAYMENT HISTORY',
    'SUMMARY REPORT',
  ]);

  // Verify no merged cells in any sheet
  for (const ws of wb.worksheets) {
    assert.equal(ws.hasMerges, false, `Sheet ${ws.name} must not merge cells`);
    assert.equal(ws.views[0]?.state, 'frozen', `Sheet ${ws.name} must freeze row 1`);
  }

  // Verify PAYMENT HISTORY retains February payment mapped to January rent
  const paySheet = wb.getWorksheet('PAYMENT HISTORY')!;
  assert.equal(paySheet.getRow(2).getCell(5).value, 'January');
  assert.equal(paySheet.getRow(2).getCell(7).value, '2026-02-02');
  assert.equal(paySheet.getRow(2).getCell(8).value, 5000);

  // Verify SUMMARY REPORT totals match exact paise-derived rupee totals
  const summarySheet = wb.getWorksheet('SUMMARY REPORT')!;
  assert.equal(summarySheet.getRow(2).getCell(4).value, 8000);  // Expected
  assert.equal(summarySheet.getRow(2).getCell(5).value, 5000);  // Collected
  assert.equal(summarySheet.getRow(2).getCell(6).value, 3000);  // Pending
  assert.equal(summarySheet.getRow(2).getCell(7).value, 50000); // Advance held
  assert.equal(summarySheet.getRow(4).getCell(1).value, 'TOTAL');
  assert.equal(summarySheet.getRow(4).getCell(4).value, 8000);
  assert.equal(summarySheet.getRow(4).getCell(5).value, 5000);
  assert.equal(summarySheet.getRow(4).getCell(6).value, 3000);
  assert.equal(summarySheet.getRow(4).getCell(7).value, 50000);
});

test('PDFKit generates a valid A4 PDF document buffer', async () => {
  const dataset = createFixtureDataset();
  const buffer = await generatePdfReport(dataset, 'complete');
  assert.ok(buffer.length > 1000, 'PDF buffer should be non-empty');
  assert.equal(buffer.subarray(0, 5).toString('utf8'), '%PDF-');
});

test('docx generates a valid Word (.docx) document buffer', async () => {
  const dataset = createFixtureDataset();
  const buffer = await generateWordDocument(dataset);
  assert.ok(buffer.length > 1000, 'DOCX buffer should be non-empty');
  // DOCX is a ZIP archive starting with PK\x03\x04
  assert.equal(buffer.subarray(0, 2).toString('utf8'), 'PK');
});
