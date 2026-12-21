import { PaymentRecord, RentRecord } from '@/types/finance';

export interface DashboardSummary {
  filter: { month: number; year: number; houseId: string | null };
  counts: {
    totalHouses: number;
    occupiedHouses: number;
    vacantHouses: number;
    activeTenants: number;
  };
  financials: {
    expectedMonthlyRentPaise: number;
    expectedMonthlyRent: number;
    collectedThisMonthPaise: number;
    collectedThisMonth: number;
    pendingRentPaise: number;
    pendingRent: number;
    totalAdvanceHeldPaise: number;
    totalAdvanceHeld: number;
  };
  pendingSummary: RentRecord[];
  recentPayments: PaymentRecord[];
  houses: { id: string; houseCode: string; houseName: string }[];
}

export interface MonthlyReportSummary {
  month: number;
  year: number;
  houseId: string | null;
  totals: {
    totalExpectedPaise: number;
    totalExpected: number;
    totalCollectedPaise: number;
    totalCollected: number;
    totalPendingPaise: number;
    totalPending: number;
    paidCount: number;
    partialCount: number;
    pendingCount: number;
    overdueCount: number;
  };
  rentRecords: RentRecord[];
  payments: PaymentRecord[];
}
