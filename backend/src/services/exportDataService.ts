import {
  AdvanceTransactionDto,
  PaymentRecordDto,
  RentRecordDto,
  listAdvanceTransactions,
  listPayments,
  listRentRecords,
} from './financeService';
import { HouseRecord, listHouses } from './houseService';
import { TenantRecord, listTenants } from './tenantService';
import { getMonthName } from '../utils/dateUtils';
import {
  calculateAdvanceBalancePaise,
  calculateRemainingPaise,
  paiseToRupees,
  sumPaise,
} from '../utils/money';
import { ExportQuery } from '../validators/exportValidator';

export interface HouseSummaryRow {
  houseCode: string;
  houseName: string;
  location: string;
  totalRentExpectedPaise: number;
  totalRentExpected: number;
  totalRentCollectedPaise: number;
  totalRentCollected: number;
  pendingRentPaise: number;
  pendingRent: number;
  totalAdvanceHeldPaise: number;
  totalAdvanceHeld: number;
  houseStatus: string;
}

export interface ExportDataset {
  title: string;
  subtitle: string;
  generatedAtIso: string;
  scope: ExportQuery['scope'];
  houses: HouseRecord[];
  tenants: TenantRecord[];
  rentRecords: RentRecordDto[];
  advances: AdvanceTransactionDto[];
  payments: PaymentRecordDto[];
  summaryRows: HouseSummaryRow[];
  grandTotals: {
    totalRentExpectedPaise: number;
    totalRentExpected: number;
    totalRentCollectedPaise: number;
    totalRentCollected: number;
    pendingRentPaise: number;
    pendingRent: number;
    totalAdvanceHeldPaise: number;
    totalAdvanceHeld: number;
    totalPaymentsReceivedPaise: number;
    totalPaymentsReceived: number;
  };
}

export function buildExportDatasetFromRecords(params: {
  houses: HouseRecord[];
  tenants: TenantRecord[];
  rentRecords: RentRecordDto[];
  advances: AdvanceTransactionDto[];
  payments: PaymentRecordDto[];
  query: ExportQuery;
  generatedAtIso?: string;
}): ExportDataset {
  const { query } = params;
  const generatedAtIso = params.generatedAtIso ?? new Date().toISOString();

  let houses = [...params.houses];
  let tenants = [...params.tenants];
  let rentRecords = [...params.rentRecords];
  let advances = [...params.advances];
  let payments = [...params.payments];

  let subtitle = 'Complete Database Export (All Houses, Tenants & Historical Records)';

  if (query.scope === 'house' && query.houseId) {
    houses = houses.filter((h) => h.id === query.houseId);
    const houseIds = new Set(houses.map((h) => h.id));
    tenants = tenants.filter((t) => houseIds.has(t.houseId));
    rentRecords = rentRecords.filter((r) => houseIds.has(r.houseId));
    advances = advances.filter((a) => houseIds.has(a.houseId));
    payments = payments.filter((p) => houseIds.has(p.houseId));
    const h = houses[0];
    subtitle = h
      ? `House Report: ${h.houseCode} — ${h.houseName} (${h.location})`
      : 'Individual House Report';
  } else if (query.scope === 'month' && query.month && query.year) {
    rentRecords = rentRecords.filter(
      (r) => r.rentMonth === query.month && r.rentYear === query.year,
    );
    payments = payments.filter(
      (p) => p.rentMonth === query.month && p.rentYear === query.year,
    );
    const monthPrefix = `${query.year}-${String(query.month).padStart(2, '0')}`;
    advances = advances.filter((a) => a.transactionDate.startsWith(monthPrefix));
    subtitle = `Month-wise Report: ${getMonthName(query.month)} ${query.year}`;
  } else if (query.scope === 'year' && query.year) {
    rentRecords = rentRecords.filter((r) => r.rentYear === query.year);
    payments = payments.filter((p) => p.rentYear === query.year);
    const yearPrefix = `${query.year}-`;
    advances = advances.filter((a) => a.transactionDate.startsWith(yearPrefix));
    subtitle = `Year-wise Report: ${query.year}`;
  }

  if (query.tenantId) {
    tenants = tenants.filter((t) => t.id === query.tenantId);
    rentRecords = rentRecords.filter((r) => r.tenantId === query.tenantId);
    advances = advances.filter((a) => a.tenantId === query.tenantId);
    payments = payments.filter((p) => p.tenantId === query.tenantId);
  }

  // Deterministic ordering
  houses.sort((a, b) =>
    a.houseCode.localeCompare(b.houseCode, undefined, { numeric: true }),
  );
  tenants.sort((a, b) =>
    a.tenantCode.localeCompare(b.tenantCode, undefined, { numeric: true }),
  );
  rentRecords.sort((a, b) => {
    if (a.rentYear !== b.rentYear) return a.rentYear - b.rentYear;
    if (a.rentMonth !== b.rentMonth) return a.rentMonth - b.rentMonth;
    return a.houseCode.localeCompare(b.houseCode, undefined, { numeric: true });
  });
  advances.sort((a, b) => a.transactionDate.localeCompare(b.transactionDate));
  payments.sort((a, b) => a.paymentDate.localeCompare(b.paymentDate));

  // Build Worksheet 6: SUMMARY REPORT per house using exact integer paise sums
  const summaryRows: HouseSummaryRow[] = houses.map((h) => {
    const houseRents = rentRecords.filter((r) => r.houseId === h.id);
    const houseAdvances = advances.filter((a) => a.houseId === h.id);

    const totalRentExpectedPaise = sumPaise(
      houseRents.map((r) => r.rentAmountPaise),
    );
    const totalRentCollectedPaise = sumPaise(
      houseRents.map((r) => r.amountPaidPaise),
    );
    const pendingRentPaise = calculateRemainingPaise(
      totalRentExpectedPaise,
      totalRentCollectedPaise,
    );
    const totalAdvanceHeldPaise = calculateAdvanceBalancePaise(
      sumPaise(houseAdvances.map((a) => a.advanceReceivedPaise)),
      sumPaise(houseAdvances.map((a) => a.refundPaise)),
      sumPaise(houseAdvances.map((a) => a.adjustmentPaise)),
    );

    return {
      houseCode: h.houseCode,
      houseName: h.houseName,
      location: h.location,
      totalRentExpectedPaise,
      totalRentExpected: paiseToRupees(totalRentExpectedPaise),
      totalRentCollectedPaise,
      totalRentCollected: paiseToRupees(totalRentCollectedPaise),
      pendingRentPaise,
      pendingRent: paiseToRupees(pendingRentPaise),
      totalAdvanceHeldPaise,
      totalAdvanceHeld: paiseToRupees(totalAdvanceHeldPaise),
      houseStatus: h.status,
    };
  });

  const totalRentExpectedPaise = sumPaise(
    summaryRows.map((s) => s.totalRentExpectedPaise),
  );
  const totalRentCollectedPaise = sumPaise(
    summaryRows.map((s) => s.totalRentCollectedPaise),
  );
  const pendingRentPaise = calculateRemainingPaise(
    totalRentExpectedPaise,
    totalRentCollectedPaise,
  );
  const totalAdvanceHeldPaise = sumPaise(
    summaryRows.map((s) => s.totalAdvanceHeldPaise),
  );
  const totalPaymentsReceivedPaise = sumPaise(
    payments.map((p) => p.amountReceivedPaise),
  );

  return {
    title: 'Rental House Manager',
    subtitle,
    generatedAtIso,
    scope: query.scope,
    houses,
    tenants,
    rentRecords,
    advances,
    payments,
    summaryRows,
    grandTotals: {
      totalRentExpectedPaise,
      totalRentExpected: paiseToRupees(totalRentExpectedPaise),
      totalRentCollectedPaise,
      totalRentCollected: paiseToRupees(totalRentCollectedPaise),
      pendingRentPaise,
      pendingRent: paiseToRupees(pendingRentPaise),
      totalAdvanceHeldPaise,
      totalAdvanceHeld: paiseToRupees(totalAdvanceHeldPaise),
      totalPaymentsReceivedPaise,
      totalPaymentsReceived: paiseToRupees(totalPaymentsReceivedPaise),
    },
  };
}

export async function fetchExportDataset(
  uid: string,
  query: ExportQuery,
): Promise<ExportDataset> {
  // Complete export intentionally fetches ALL records with no screen filter
  const [houses, tenants, rentRecords, advances, payments] = await Promise.all([
    listHouses(uid, {}),
    listTenants(uid, {}),
    listRentRecords(uid, {}),
    listAdvanceTransactions(uid, {}),
    listPayments(uid, {}),
  ]);

  return buildExportDatasetFromRecords({
    houses,
    tenants,
    rentRecords,
    advances,
    payments,
    query,
  });
}
