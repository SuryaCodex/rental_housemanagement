export type RentPaymentStatus = 'Paid' | 'Partially Paid' | 'Pending' | 'Overdue';
export type PaymentMethod = 'Cash' | 'UPI' | 'Bank transfer' | 'Other';
export type AdvanceType =
  | 'Initial Advance'
  | 'Additional Advance'
  | 'Partial Refund'
  | 'Full Refund'
  | 'Adjustment';

export interface RentRecord {
  id: string;
  rentRecordCode: string;
  userId: string;
  houseId: string;
  houseCode: string;
  houseName: string;
  tenantId: string;
  tenantCode: string;
  tenantName: string;
  tenancyId: string;
  rentMonth: number;
  rentYear: number;
  dueDate: string;
  rentAmountPaise: number;
  rentAmount: number;
  amountPaidPaise: number;
  amountPaid: number;
  remainingBalancePaise: number;
  remainingBalance: number;
  paymentStatus: RentPaymentStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  paymentCode: string;
  rentRecordId: string;
  rentRecordCode: string;
  houseId: string;
  houseCode: string;
  houseName: string;
  tenantId: string;
  tenantCode: string;
  tenantName: string;
  rentMonth: number;
  rentYear: number;
  paymentDate: string;
  amountReceivedPaise: number;
  amountReceived: number;
  paymentMethod: PaymentMethod;
  referenceNumber: string;
  notes: string;
  entryType: 'Payment' | 'Reversal';
  reversesPaymentId: string | null;
  createdAt: string;
}

export interface AdvanceTransaction {
  id: string;
  transactionCode: string;
  houseId: string;
  houseCode: string;
  houseName: string;
  tenantId: string;
  tenantCode: string;
  tenantName: string;
  transactionDate: string;
  type: AdvanceType;
  advanceReceivedPaise: number;
  advanceReceived: number;
  refundPaise: number;
  refund: number;
  adjustmentPaise: number;
  adjustment: number;
  balanceAfterPaise: number;
  balanceAfter: number;
  notes: string;
  createdAt: string;
}

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export function monthLabel(month: number, year: number): string {
  const short = (MONTH_NAMES[month - 1] ?? `M${month}`).slice(0, 3);
  return `${short} ${year}`;
}
