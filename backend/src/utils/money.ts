/**
 * Paise-safe monetary utilities.
 *
 * RULE (Section 7): Never use JavaScript floating-point arithmetic directly for
 * monetary totals. Every amount stored in Cloud Firestore and summed across
 * ledgers uses exact integer paise (₹1 = 100 paise).
 */

export type RentPaymentStatus = 'Paid' | 'Partially Paid' | 'Pending' | 'Overdue';

export function rupeesToPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) {
    throw new Error('Monetary amount must be a finite number.');
  }
  // Round after scaling to safely eliminate binary float noise (e.g. 19.99 * 100 = 1998.999999)
  const str = rupees.toFixed(2);
  const [whole, fraction = '00'] = str.split('.');
  const sign = whole.startsWith('-') ? -1 : 1;
  const absWhole = whole.replace('-', '');
  const result = sign * (Number(absWhole) * 100 + Number(fraction.padEnd(2, '0')));
  if (!Number.isSafeInteger(result)) {
    throw new Error('Monetary amount exceeds safe integer range.');
  }
  return result === 0 ? 0 : result;
}

export function paiseToRupees(paise: number): number {
  assertIntegerPaise(paise, 'paise');
  return paise / 100;
}

export function assertIntegerPaise(value: number, label = 'amountPaise'): void {
  if (!Number.isSafeInteger(value)) {
    throw new Error(`${label} must be a safe integer in paise.`);
  }
}

export function sumPaise(amounts: number[]): number {
  let total = 0;
  for (const amount of amounts) {
    assertIntegerPaise(amount);
    total += amount;
  }
  return total;
}

/**
 * Formula (Section 7):
 * Remaining Balance = Rent Due - Total Payments Allocated
 */
export function calculateRemainingPaise(
  rentDuePaise: number,
  totalAllocatedPaymentsPaise: number,
): number {
  assertIntegerPaise(rentDuePaise, 'rentDuePaise');
  assertIntegerPaise(totalAllocatedPaymentsPaise, 'totalAllocatedPaymentsPaise');
  return Math.max(0, rentDuePaise - totalAllocatedPaymentsPaise);
}

/**
 * Formula (Section 8):
 * Current Advance Balance = Total Advance Received - Total Refunds - Total Adjustments
 */
export function calculateAdvanceBalancePaise(
  totalReceivedPaise: number,
  totalRefundsPaise: number,
  totalAdjustmentsPaise: number,
): number {
  assertIntegerPaise(totalReceivedPaise, 'totalReceivedPaise');
  assertIntegerPaise(totalRefundsPaise, 'totalRefundsPaise');
  assertIntegerPaise(totalAdjustmentsPaise, 'totalAdjustmentsPaise');
  return totalReceivedPaise - totalRefundsPaise - totalAdjustmentsPaise;
}

export function deriveRentStatus(params: {
  rentDuePaise: number;
  amountPaidPaise: number;
  dueDateIso: string; // YYYY-MM-DD
  todayIso?: string;  // YYYY-MM-DD
}): RentPaymentStatus {
  const { rentDuePaise, amountPaidPaise, dueDateIso } = params;
  const todayIso = params.todayIso ?? new Date().toISOString().slice(0, 10);

  if (amountPaidPaise >= rentDuePaise) {
    return 'Paid';
  }
  if (amountPaidPaise > 0) {
    return 'Partially Paid';
  }
  if (dueDateIso < todayIso) {
    return 'Overdue';
  }
  return 'Pending';
}

export function formatINRFromPaise(paise: number): string {
  const rupees = paiseToRupees(paise);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}
