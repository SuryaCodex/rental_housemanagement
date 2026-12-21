import { listAdvanceTransactions, listPayments, listRentRecords } from './financeService';
import { getHouseById, listHouses } from './houseService';
import { listTenants } from './tenantService';
import {
  calculateAdvanceBalancePaise,
  calculateRemainingPaise,
  paiseToRupees,
  sumPaise,
} from '../utils/money';

export async function getDashboardSummary(
  uid: string,
  filters: { month?: number; year?: number; houseId?: string },
) {
  const now = new Date();
  const month = filters.month ?? now.getMonth() + 1;
  const year = filters.year ?? now.getFullYear();

  const [allHouses, allTenants, allRent, allPayments, allAdvances] =
    await Promise.all([
      listHouses(uid, {}),
      listTenants(uid, {}),
      listRentRecords(uid, { houseId: filters.houseId }),
      listPayments(uid, { houseId: filters.houseId }),
      listAdvanceTransactions(uid, { houseId: filters.houseId }),
    ]);

  const activeHouses = allHouses.filter((h) => {
    if (h.status === 'Archived') return false;
    return !filters.houseId || h.id === filters.houseId;
  });

  const occupiedHouses = activeHouses.filter((h) => h.status === 'Occupied').length;
  const vacantHouses = activeHouses.filter((h) => h.status === 'Vacant').length;

  const activeTenants = allTenants.filter((t) => {
    if (t.occupancyStatus !== 'Active') return false;
    return !filters.houseId || t.houseId === filters.houseId;
  }).length;

  // Rent records matching the selected month & year
  const periodRent = allRent.filter(
    (r) => r.rentMonth === month && r.rentYear === year,
  );

  // If rent records exist for the period, sum them; otherwise expected equals active tenants' agreed rent
  const expectedMonthlyRentPaise =
    periodRent.length > 0
      ? sumPaise(periodRent.map((r) => r.rentAmountPaise))
      : sumPaise(
          allTenants
            .filter(
              (t) =>
                t.occupancyStatus === 'Active' &&
                (!filters.houseId || t.houseId === filters.houseId),
            )
            .map((t) => t.agreedMonthlyRentPaise),
        );

  const collectedThisMonthPaise = sumPaise(
    periodRent.map((r) => r.amountPaidPaise),
  );
  const pendingRentPaise = sumPaise(
    periodRent.map((r) => r.remainingBalancePaise),
  );

  // Total Advance Held = Total Received - Total Refunds - Total Adjustments
  const totalAdvReceivedPaise = sumPaise(
    allAdvances.map((a) => a.advanceReceivedPaise),
  );
  const totalAdvRefundPaise = sumPaise(allAdvances.map((a) => a.refundPaise));
  const totalAdvAdjustPaise = sumPaise(
    allAdvances.map((a) => a.adjustmentPaise),
  );
  const totalAdvanceHeldPaise = calculateAdvanceBalancePaise(
    totalAdvReceivedPaise,
    totalAdvRefundPaise,
    totalAdvAdjustPaise,
  );

  const pendingItems = allRent
    .filter((r) => r.remainingBalancePaise > 0)
    .slice(0, 10);

  const recentPayments = allPayments.slice(0, 8);

  return {
    filter: { month, year, houseId: filters.houseId ?? null },
    counts: {
      totalHouses: activeHouses.length,
      occupiedHouses,
      vacantHouses,
      activeTenants,
    },
    financials: {
      expectedMonthlyRentPaise,
      expectedMonthlyRent: paiseToRupees(expectedMonthlyRentPaise),
      collectedThisMonthPaise,
      collectedThisMonth: paiseToRupees(collectedThisMonthPaise),
      pendingRentPaise,
      pendingRent: paiseToRupees(pendingRentPaise),
      totalAdvanceHeldPaise,
      totalAdvanceHeld: paiseToRupees(totalAdvanceHeldPaise),
    },
    pendingSummary: pendingItems,
    recentPayments,
    houses: allHouses
      .filter((h) => h.status !== 'Archived')
      .map((h) => ({ id: h.id, houseCode: h.houseCode, houseName: h.houseName })),
  };
}

export async function getMonthlyReport(
  uid: string,
  filters: { month?: number; year?: number; houseId?: string },
) {
  const now = new Date();
  const month = filters.month ?? now.getMonth() + 1;
  const year = filters.year ?? now.getFullYear();

  const [rentRecords, payments] = await Promise.all([
    listRentRecords(uid, { month, year, houseId: filters.houseId }),
    listPayments(uid, { month, year, houseId: filters.houseId }),
  ]);

  const totalExpectedPaise = sumPaise(rentRecords.map((r) => r.rentAmountPaise));
  const totalCollectedPaise = sumPaise(rentRecords.map((r) => r.amountPaidPaise));
  const totalPendingPaise = sumPaise(
    rentRecords.map((r) => r.remainingBalancePaise),
  );

  return {
    month,
    year,
    houseId: filters.houseId ?? null,
    totals: {
      totalExpectedPaise,
      totalExpected: paiseToRupees(totalExpectedPaise),
      totalCollectedPaise,
      totalCollected: paiseToRupees(totalCollectedPaise),
      totalPendingPaise,
      totalPending: paiseToRupees(totalPendingPaise),
      paidCount: rentRecords.filter((r) => r.paymentStatus === 'Paid').length,
      partialCount: rentRecords.filter((r) => r.paymentStatus === 'Partially Paid').length,
      pendingCount: rentRecords.filter((r) => r.paymentStatus === 'Pending').length,
      overdueCount: rentRecords.filter((r) => r.paymentStatus === 'Overdue').length,
    },
    rentRecords,
    payments,
  };
}

export async function getHouseReport(uid: string, houseId: string) {
  const [house, tenants, rentRecords, payments, advances] = await Promise.all([
    getHouseById(uid, houseId),
    listTenants(uid, { houseId }),
    listRentRecords(uid, { houseId }),
    listPayments(uid, { houseId }),
    listAdvanceTransactions(uid, { houseId }),
  ]);

  const totalExpectedPaise = sumPaise(rentRecords.map((r) => r.rentAmountPaise));
  const totalCollectedPaise = sumPaise(rentRecords.map((r) => r.amountPaidPaise));
  const totalPendingPaise = calculateRemainingPaise(
    totalExpectedPaise,
    totalCollectedPaise,
  );
  const totalAdvanceHeldPaise = calculateAdvanceBalancePaise(
    sumPaise(advances.map((a) => a.advanceReceivedPaise)),
    sumPaise(advances.map((a) => a.refundPaise)),
    sumPaise(advances.map((a) => a.adjustmentPaise)),
  );

  return {
    house,
    totals: {
      totalExpectedPaise,
      totalExpected: paiseToRupees(totalExpectedPaise),
      totalCollectedPaise,
      totalCollected: paiseToRupees(totalCollectedPaise),
      totalPendingPaise,
      totalPending: paiseToRupees(totalPendingPaise),
      totalAdvanceHeldPaise,
      totalAdvanceHeld: paiseToRupees(totalAdvanceHeldPaise),
    },
    tenants,
    rentRecords,
    payments,
    advances,
  };
}
