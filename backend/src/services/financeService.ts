import { FieldValue } from 'firebase-admin/firestore';

import { getAdminDb } from '../config/firebase';
import { getTodayIso } from '../utils/dateUtils';
import { HttpError } from '../utils/httpError';
import {
  RentPaymentStatus,
  calculateAdvanceBalancePaise,
  calculateRemainingPaise,
  deriveRentStatus,
  paiseToRupees,
  rupeesToPaise,
  sumPaise,
} from '../utils/money';
import {
  AdvanceType,
  CreateAdvanceInput,
  CreatePaymentInput,
  CreateRentInput,
  PaymentMethod,
  ReversePaymentInput,
  UpdateRentInput,
} from '../validators/financeValidator';

export interface RentRecordDto {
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

export interface PaymentRecordDto {
  id: string;
  paymentCode: string;
  userId: string;
  rentRecordId: string;
  rentRecordCode: string;
  tenancyId: string;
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
  isReversed: boolean;
  createdAt: string;
}

export interface AdvanceTransactionDto {
  id: string;
  transactionCode: string;
  userId: string;
  houseId: string;
  houseCode: string;
  houseName: string;
  tenantId: string;
  tenantCode: string;
  tenantName: string;
  tenancyId: string | null;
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

function userDoc(uid: string) {
  return getAdminDb().collection('users').doc(uid);
}

function formatCode(prefix: string, num: number): string {
  return `${prefix}-${String(num).padStart(3, '0')}`;
}

function defaultDueDate(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}-05`;
}

function mapRentDoc(id: string, data: FirebaseFirestore.DocumentData): RentRecordDto {
  const rentAmountPaise = Number(data.rentAmountPaise ?? 0);
  const amountPaidPaise = Math.max(0, Number(data.amountPaidPaise ?? 0));
  const remainingBalancePaise = calculateRemainingPaise(rentAmountPaise, amountPaidPaise);
  const dueDate = String(data.dueDate ?? defaultDueDate(Number(data.rentYear), Number(data.rentMonth)));
  const paymentStatus = deriveRentStatus({
    rentDuePaise: rentAmountPaise,
    amountPaidPaise,
    dueDateIso: dueDate,
  });

  return {
    id,
    rentRecordCode: String(data.rentRecordCode ?? ''),
    userId: String(data.userId ?? ''),
    houseId: String(data.houseId ?? ''),
    houseCode: String(data.houseCode ?? ''),
    houseName: String(data.houseName ?? ''),
    tenantId: String(data.tenantId ?? ''),
    tenantCode: String(data.tenantCode ?? ''),
    tenantName: String(data.tenantName ?? ''),
    tenancyId: String(data.tenancyId ?? ''),
    rentMonth: Number(data.rentMonth ?? 1),
    rentYear: Number(data.rentYear ?? 2026),
    dueDate,
    rentAmountPaise,
    rentAmount: paiseToRupees(rentAmountPaise),
    amountPaidPaise,
    amountPaid: paiseToRupees(amountPaidPaise),
    remainingBalancePaise,
    remainingBalance: paiseToRupees(remainingBalancePaise),
    paymentStatus,
    notes: typeof data.notes === 'string' ? data.notes : '',
    createdAt: typeof data.createdAtIso === 'string' ? data.createdAtIso : '',
    updatedAt: typeof data.updatedAtIso === 'string' ? data.updatedAtIso : '',
  };
}

function mapPaymentDoc(id: string, data: FirebaseFirestore.DocumentData): PaymentRecordDto {
  const amountReceivedPaise = Number(data.amountReceivedPaise ?? 0);
  return {
    id,
    paymentCode: String(data.paymentCode ?? ''),
    userId: String(data.userId ?? ''),
    rentRecordId: String(data.rentRecordId ?? ''),
    rentRecordCode: String(data.rentRecordCode ?? ''),
    tenancyId: String(data.tenancyId ?? ''),
    houseId: String(data.houseId ?? ''),
    houseCode: String(data.houseCode ?? ''),
    houseName: String(data.houseName ?? ''),
    tenantId: String(data.tenantId ?? ''),
    tenantCode: String(data.tenantCode ?? ''),
    tenantName: String(data.tenantName ?? ''),
    rentMonth: Number(data.rentMonth ?? 1),
    rentYear: Number(data.rentYear ?? 2026),
    paymentDate: String(data.paymentDate ?? ''),
    amountReceivedPaise,
    amountReceived: paiseToRupees(amountReceivedPaise),
    paymentMethod: (data.paymentMethod as PaymentMethod) ?? 'Cash',
    referenceNumber: typeof data.referenceNumber === 'string' ? data.referenceNumber : '',
    notes: typeof data.notes === 'string' ? data.notes : '',
    entryType: data.entryType === 'Reversal' ? 'Reversal' : 'Payment',
    reversesPaymentId:
      typeof data.reversesPaymentId === 'string' ? data.reversesPaymentId : null,
    isReversed: Boolean(data.isReversed),
    createdAt: typeof data.createdAtIso === 'string' ? data.createdAtIso : '',
  };
}

function mapAdvanceDoc(
  id: string,
  data: FirebaseFirestore.DocumentData,
): AdvanceTransactionDto {
  const advanceReceivedPaise = Number(data.advanceReceivedPaise ?? 0);
  const refundPaise = Number(data.refundPaise ?? 0);
  const adjustmentPaise = Number(data.adjustmentPaise ?? 0);
  const balanceAfterPaise = Number(data.balanceAfterPaise ?? 0);

  return {
    id,
    transactionCode: String(data.transactionCode ?? ''),
    userId: String(data.userId ?? ''),
    houseId: String(data.houseId ?? ''),
    houseCode: String(data.houseCode ?? ''),
    houseName: String(data.houseName ?? ''),
    tenantId: String(data.tenantId ?? ''),
    tenantCode: String(data.tenantCode ?? ''),
    tenantName: String(data.tenantName ?? ''),
    tenancyId: typeof data.tenancyId === 'string' ? data.tenancyId : null,
    transactionDate: String(data.transactionDate ?? ''),
    type: (data.type as AdvanceType) ?? 'Initial Advance',
    advanceReceivedPaise,
    advanceReceived: paiseToRupees(advanceReceivedPaise),
    refundPaise,
    refund: paiseToRupees(refundPaise),
    adjustmentPaise,
    adjustment: paiseToRupees(adjustmentPaise),
    balanceAfterPaise,
    balanceAfter: paiseToRupees(balanceAfterPaise),
    notes: typeof data.notes === 'string' ? data.notes : '',
    createdAt: typeof data.createdAtIso === 'string' ? data.createdAtIso : '',
  };
}

/* ==================== MONTHLY RENT ==================== */

export async function listRentRecords(
  uid: string,
  filters: {
    houseId?: string;
    tenantId?: string;
    month?: number;
    year?: number;
    status?: RentPaymentStatus;
  },
): Promise<RentRecordDto[]> {
  let query: FirebaseFirestore.Query = userDoc(uid).collection('rent_records');
  if (filters.houseId) query = query.where('houseId', '==', filters.houseId);
  if (filters.tenantId) query = query.where('tenantId', '==', filters.tenantId);

  const snapshot = await query.get();
  let items = snapshot.docs.map((d) => mapRentDoc(d.id, d.data()));

  if (filters.month !== undefined) {
    items = items.filter((r) => r.rentMonth === filters.month);
  }
  if (filters.year !== undefined) {
    items = items.filter((r) => r.rentYear === filters.year);
  }
  if (filters.status) {
    items = items.filter((r) => r.paymentStatus === filters.status);
  }

  items.sort((a, b) => {
    if (b.rentYear !== a.rentYear) return b.rentYear - a.rentYear;
    if (b.rentMonth !== a.rentMonth) return b.rentMonth - a.rentMonth;
    return a.houseCode.localeCompare(b.houseCode, undefined, { numeric: true });
  });

  return items;
}

export async function getRentRecordWithPayments(
  uid: string,
  rentRecordId: string,
): Promise<{ rentRecord: RentRecordDto; payments: PaymentRecordDto[] }> {
  const ref = userDoc(uid).collection('rent_records').doc(rentRecordId);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new HttpError(404, 'Rent record not found.', 'RENT_NOT_FOUND');
  }
  if (snap.data()!.userId !== uid) {
    throw new HttpError(403, 'Forbidden access to rent record.', 'FORBIDDEN');
  }

  const paymentsSnap = await userDoc(uid)
    .collection('payments')
    .where('rentRecordId', '==', rentRecordId)
    .get();

  const payments = paymentsSnap.docs
    .map((d) => mapPaymentDoc(d.id, d.data()))
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));

  return { rentRecord: mapRentDoc(snap.id, snap.data()!), payments };
}

export async function createRentRecord(
  uid: string,
  input: CreateRentInput,
): Promise<RentRecordDto> {
  const db = getAdminDb();
  const root = userDoc(uid);
  const tenancyRef = root.collection('tenancies').doc(input.tenancyId);
  const lockRef = root
    .collection('meta')
    .doc(`rentLock_${input.tenancyId}_${input.rentYear}_${input.rentMonth}`);
  const countersRef = root.collection('meta').doc('counters');
  const rentRef = root.collection('rent_records').doc();
  const nowIso = new Date().toISOString();

  return db.runTransaction(async (tx) => {
    const tenancySnap = await tx.get(tenancyRef);
    if (!tenancySnap.exists) {
      throw new HttpError(404, 'Tenancy not found.', 'TENANCY_NOT_FOUND');
    }
    const tenancy = tenancySnap.data()!;
    if (tenancy.userId !== uid) {
      throw new HttpError(403, 'Forbidden access to tenancy.', 'FORBIDDEN');
    }

    const lockSnap = await tx.get(lockRef);
    if (lockSnap.exists) {
      throw new HttpError(
        409,
        `Rent record already exists for ${tenancy.houseCode} (${input.rentMonth}/${input.rentYear}).`,
        'DUPLICATE_RENT_RECORD',
      );
    }

    const counterSnap = await tx.get(countersRef);
    const rentSeq = (counterSnap.exists ? Number(counterSnap.data()?.rentSeq ?? 0) : 0) + 1;
    const rentRecordCode = formatCode('RENT', rentSeq);

    const rentAmountPaise =
      input.rentAmount !== undefined
        ? rupeesToPaise(input.rentAmount)
        : Number(tenancy.agreedMonthlyRentPaise ?? 0);

    const dueDate = input.dueDate ?? defaultDueDate(input.rentYear, input.rentMonth);
    const paymentStatus = deriveRentStatus({
      rentDuePaise: rentAmountPaise,
      amountPaidPaise: 0,
      dueDateIso: dueDate,
    });

    const docData = {
      id: rentRef.id,
      rentRecordCode,
      userId: uid,
      houseId: tenancy.houseId,
      houseCode: tenancy.houseCode,
      houseName: tenancy.houseName,
      tenantId: tenancy.tenantId,
      tenantCode: tenancy.tenantCode,
      tenantName: tenancy.tenantName,
      tenancyId: tenancyRef.id,
      rentMonth: input.rentMonth,
      rentYear: input.rentYear,
      dueDate,
      rentAmountPaise,
      amountPaidPaise: 0,
      remainingBalancePaise: rentAmountPaise,
      paymentStatus,
      notes: input.notes ?? '',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };

    tx.set(rentRef, docData);
    tx.set(lockRef, {
      userId: uid,
      rentRecordId: rentRef.id,
      tenancyId: tenancyRef.id,
      rentMonth: input.rentMonth,
      rentYear: input.rentYear,
      createdAtIso: nowIso,
    });
    tx.set(countersRef, { rentSeq, updatedAtIso: nowIso }, { merge: true });

    return mapRentDoc(rentRef.id, docData);
  });
}

export async function updateRentRecord(
  uid: string,
  rentRecordId: string,
  input: UpdateRentInput,
): Promise<RentRecordDto> {
  const ref = userDoc(uid).collection('rent_records').doc(rentRecordId);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new HttpError(404, 'Rent record not found.', 'RENT_NOT_FOUND');
  }
  const existing = snap.data()!;
  if (existing.userId !== uid) {
    throw new HttpError(403, 'Forbidden access to rent record.', 'FORBIDDEN');
  }

  const nowIso = new Date().toISOString();
  const updates: Record<string, unknown> = {
    updatedAt: FieldValue.serverTimestamp(),
    updatedAtIso: nowIso,
  };
  if (input.dueDate !== undefined) updates.dueDate = input.dueDate;
  if (input.notes !== undefined) updates.notes = input.notes;

  await ref.update(updates);
  return mapRentDoc(rentRecordId, { ...existing, ...updates });
}

/* ==================== PAYMENTS (APPEND-ONLY) ==================== */

export async function listPayments(
  uid: string,
  filters: {
    houseId?: string;
    tenantId?: string;
    month?: number;
    year?: number;
    paymentDate?: string;
  },
): Promise<PaymentRecordDto[]> {
  let query: FirebaseFirestore.Query = userDoc(uid).collection('payments');
  if (filters.houseId) query = query.where('houseId', '==', filters.houseId);
  if (filters.tenantId) query = query.where('tenantId', '==', filters.tenantId);

  const snapshot = await query.get();
  let items = snapshot.docs.map((d) => mapPaymentDoc(d.id, d.data()));

  if (filters.month !== undefined) {
    items = items.filter((p) => p.rentMonth === filters.month);
  }
  if (filters.year !== undefined) {
    items = items.filter((p) => p.rentYear === filters.year);
  }
  if (filters.paymentDate) {
    items = items.filter((p) => p.paymentDate === filters.paymentDate);
  }

  items.sort((a, b) => {
    const cmp = b.paymentDate.localeCompare(a.paymentDate);
    return cmp !== 0 ? cmp : b.createdAt.localeCompare(a.createdAt);
  });

  return items;
}

export async function getPaymentById(
  uid: string,
  paymentId: string,
): Promise<PaymentRecordDto> {
  const snap = await userDoc(uid).collection('payments').doc(paymentId).get();
  if (!snap.exists) {
    throw new HttpError(404, 'Payment not found.', 'PAYMENT_NOT_FOUND');
  }
  if (snap.data()!.userId !== uid) {
    throw new HttpError(403, 'Forbidden access to payment record.', 'FORBIDDEN');
  }
  return mapPaymentDoc(snap.id, snap.data()!);
}

/**
 * Allocates a full or partial payment to a specific monthly rent record inside
 * a Firestore transaction. Never overwrites prior payments.
 */
export async function recordPayment(
  uid: string,
  input: CreatePaymentInput,
): Promise<{ payment: PaymentRecordDto; rentRecord: RentRecordDto }> {
  const db = getAdminDb();
  const root = userDoc(uid);
  const rentRef = root.collection('rent_records').doc(input.rentRecordId);
  const countersRef = root.collection('meta').doc('counters');
  const paymentRef = root.collection('payments').doc();
  const nowIso = new Date().toISOString();
  const amountPaise = rupeesToPaise(input.amountReceived);

  return db.runTransaction(async (tx) => {
    const rentSnap = await tx.get(rentRef);
    if (!rentSnap.exists) {
      throw new HttpError(404, 'Rent record not found.', 'RENT_NOT_FOUND');
    }
    const rent = rentSnap.data()!;
    if (rent.userId !== uid) {
      throw new HttpError(403, 'Forbidden access to rent record.', 'FORBIDDEN');
    }

    const currentPaidPaise = Number(rent.amountPaidPaise ?? 0);
    const rentAmountPaise = Number(rent.rentAmountPaise ?? 0);
    const currentRemainingPaise = calculateRemainingPaise(
      rentAmountPaise,
      currentPaidPaise,
    );

    if (amountPaise > currentRemainingPaise) {
      throw new HttpError(
        400,
        `Payment exceeds remaining balance (₹${paiseToRupees(currentRemainingPaise).toFixed(2)}).`,
        'OVERPAYMENT_NOT_ALLOWED',
      );
    }

    const counterSnap = await tx.get(countersRef);
    const paymentSeq =
      (counterSnap.exists ? Number(counterSnap.data()?.paymentSeq ?? 0) : 0) + 1;
    const paymentCode = formatCode('PAY', paymentSeq);

    const newPaidPaise = sumPaise([currentPaidPaise, amountPaise]);
    const newRemainingPaise = calculateRemainingPaise(rentAmountPaise, newPaidPaise);
    const newStatus = deriveRentStatus({
      rentDuePaise: rentAmountPaise,
      amountPaidPaise: newPaidPaise,
      dueDateIso: String(rent.dueDate),
    });

    const paymentData = {
      id: paymentRef.id,
      paymentCode,
      userId: uid,
      rentRecordId: rentRef.id,
      rentRecordCode: rent.rentRecordCode,
      tenancyId: rent.tenancyId,
      houseId: rent.houseId,
      houseCode: rent.houseCode,
      houseName: rent.houseName,
      tenantId: rent.tenantId,
      tenantCode: rent.tenantCode,
      tenantName: rent.tenantName,
      rentMonth: rent.rentMonth,
      rentYear: rent.rentYear,
      paymentDate: input.paymentDate,
      amountReceivedPaise: amountPaise,
      paymentMethod: input.paymentMethod,
      referenceNumber: input.referenceNumber ?? '',
      notes: input.notes ?? '',
      entryType: 'Payment',
      reversesPaymentId: null,
      isReversed: false,
      createdAt: FieldValue.serverTimestamp(),
      createdAtIso: nowIso,
    };

    tx.set(paymentRef, paymentData);
    tx.update(rentRef, {
      amountPaidPaise: newPaidPaise,
      remainingBalancePaise: newRemainingPaise,
      paymentStatus: newStatus,
      updatedAt: FieldValue.serverTimestamp(),
      updatedAtIso: nowIso,
    });
    tx.set(countersRef, { paymentSeq, updatedAtIso: nowIso }, { merge: true });

    return {
      payment: mapPaymentDoc(paymentRef.id, paymentData),
      rentRecord: mapRentDoc(rentRef.id, {
        ...rent,
        amountPaidPaise: newPaidPaise,
        remainingBalancePaise: newRemainingPaise,
        paymentStatus: newStatus,
        updatedAtIso: nowIso,
      }),
    };
  });
}

/**
 * Creates a reversal entry with audit trail instead of deleting a payment.
 */
export async function reversePayment(
  uid: string,
  paymentId: string,
  input: ReversePaymentInput,
): Promise<{ reversal: PaymentRecordDto; rentRecord: RentRecordDto }> {
  const db = getAdminDb();
  const root = userDoc(uid);
  const originalRef = root.collection('payments').doc(paymentId);
  const countersRef = root.collection('meta').doc('counters');
  const reversalRef = root.collection('payments').doc();
  const nowIso = new Date().toISOString();

  return db.runTransaction(async (tx) => {
    const origSnap = await tx.get(originalRef);
    if (!origSnap.exists) {
      throw new HttpError(404, 'Payment not found.', 'PAYMENT_NOT_FOUND');
    }
    const orig = origSnap.data()!;
    if (orig.userId !== uid) {
      throw new HttpError(403, 'Forbidden access to payment record.', 'FORBIDDEN');
    }
    if (orig.entryType === 'Reversal') {
      throw new HttpError(400, 'Cannot reverse a reversal entry.', 'INVALID_REVERSAL');
    }

    const existingReversals = await tx.get(
      root.collection('payments').where('reversesPaymentId', '==', paymentId),
    );
    if (!existingReversals.empty) {
      throw new HttpError(
        409,
        'This payment has already been reversed.',
        'ALREADY_REVERSED',
      );
    }

    const rentRef = root.collection('rent_records').doc(String(orig.rentRecordId));
    const rentSnap = await tx.get(rentRef);
    if (!rentSnap.exists) {
      throw new HttpError(404, 'Linked rent record not found.', 'RENT_NOT_FOUND');
    }
    const rent = rentSnap.data()!;

    const counterSnap = await tx.get(countersRef);
    const paymentSeq =
      (counterSnap.exists ? Number(counterSnap.data()?.paymentSeq ?? 0) : 0) + 1;
    const paymentCode = formatCode('REV', paymentSeq);

    const reversalPaise = -Math.abs(Number(orig.amountReceivedPaise ?? 0));
    const newPaidPaise = Math.max(
      0,
      sumPaise([Number(rent.amountPaidPaise ?? 0), reversalPaise]),
    );
    const rentAmountPaise = Number(rent.rentAmountPaise ?? 0);
    const newRemainingPaise = calculateRemainingPaise(rentAmountPaise, newPaidPaise);
    const newStatus = deriveRentStatus({
      rentDuePaise: rentAmountPaise,
      amountPaidPaise: newPaidPaise,
      dueDateIso: String(rent.dueDate),
    });

    const reversalData = {
      id: reversalRef.id,
      paymentCode,
      userId: uid,
      rentRecordId: orig.rentRecordId,
      rentRecordCode: orig.rentRecordCode,
      tenancyId: orig.tenancyId,
      houseId: orig.houseId,
      houseCode: orig.houseCode,
      houseName: orig.houseName,
      tenantId: orig.tenantId,
      tenantCode: orig.tenantCode,
      tenantName: orig.tenantName,
      rentMonth: orig.rentMonth,
      rentYear: orig.rentYear,
      paymentDate: input.paymentDate ?? getTodayIso(),
      amountReceivedPaise: reversalPaise,
      paymentMethod: orig.paymentMethod,
      referenceNumber: `REV-OF-${orig.paymentCode}`,
      notes: `Reversal of ${orig.paymentCode}: ${input.reason}`,
      entryType: 'Reversal',
      reversesPaymentId: paymentId,
      isReversed: false,
      createdAt: FieldValue.serverTimestamp(),
      createdAtIso: nowIso,
    };

    tx.set(reversalRef, reversalData);
    tx.update(rentRef, {
      amountPaidPaise: newPaidPaise,
      remainingBalancePaise: newRemainingPaise,
      paymentStatus: newStatus,
      updatedAt: FieldValue.serverTimestamp(),
      updatedAtIso: nowIso,
    });
    tx.set(countersRef, { paymentSeq, updatedAtIso: nowIso }, { merge: true });

    return {
      reversal: mapPaymentDoc(reversalRef.id, reversalData),
      rentRecord: mapRentDoc(rentRef.id, {
        ...rent,
        amountPaidPaise: newPaidPaise,
        remainingBalancePaise: newRemainingPaise,
        paymentStatus: newStatus,
        updatedAtIso: nowIso,
      }),
    };
  });
}

/* ==================== ADVANCE DEPOSITS (INDEPENDENT LEDGER) ==================== */

export async function listAdvanceTransactions(
  uid: string,
  filters: { houseId?: string; tenantId?: string },
): Promise<AdvanceTransactionDto[]> {
  let query: FirebaseFirestore.Query = userDoc(uid).collection('advance_transactions');
  if (filters.houseId) query = query.where('houseId', '==', filters.houseId);
  if (filters.tenantId) query = query.where('tenantId', '==', filters.tenantId);

  const snapshot = await query.get();
  const items = snapshot.docs.map((d) => mapAdvanceDoc(d.id, d.data()));

  items.sort((a, b) => {
    const cmp = b.transactionDate.localeCompare(a.transactionDate);
    return cmp !== 0 ? cmp : b.createdAt.localeCompare(a.createdAt);
  });

  return items;
}

export async function getAdvanceById(
  uid: string,
  transactionId: string,
): Promise<AdvanceTransactionDto> {
  const snap = await userDoc(uid)
    .collection('advance_transactions')
    .doc(transactionId)
    .get();
  if (!snap.exists) {
    throw new HttpError(404, 'Advance transaction not found.', 'ADVANCE_NOT_FOUND');
  }
  if (snap.data()!.userId !== uid) {
    throw new HttpError(403, 'Forbidden access to advance record.', 'FORBIDDEN');
  }
  return mapAdvanceDoc(snap.id, snap.data()!);
}

/**
 * Records an independent advance deposit transaction (never auto-deducts from rent).
 * Computes exact balance using: Total Received - Total Refunds - Total Adjustments.
 */
export async function recordAdvanceTransaction(
  uid: string,
  input: CreateAdvanceInput,
): Promise<AdvanceTransactionDto> {
  const db = getAdminDb();
  const root = userDoc(uid);
  const tenantRef = root.collection('tenants').doc(input.tenantId);
  const countersRef = root.collection('meta').doc('counters');
  const advRef = root.collection('advance_transactions').doc();
  const nowIso = new Date().toISOString();
  const amountPaise = rupeesToPaise(input.amount);

  return db.runTransaction(async (tx) => {
    const tenantSnap = await tx.get(tenantRef);
    if (!tenantSnap.exists) {
      throw new HttpError(404, 'Tenant not found.', 'TENANT_NOT_FOUND');
    }
    const tenant = tenantSnap.data()!;
    if (tenant.userId !== uid) {
      throw new HttpError(403, 'Forbidden access to tenant record.', 'FORBIDDEN');
    }

    const existingSnap = await tx.get(
      root.collection('advance_transactions').where('tenantId', '==', input.tenantId),
    );

    const totalReceivedPaise = sumPaise(
      existingSnap.docs.map((d) => Number(d.data().advanceReceivedPaise ?? 0)),
    );
    const totalRefundsPaise = sumPaise(
      existingSnap.docs.map((d) => Number(d.data().refundPaise ?? 0)),
    );
    const totalAdjustmentsPaise = sumPaise(
      existingSnap.docs.map((d) => Number(d.data().adjustmentPaise ?? 0)),
    );

    let addReceived = 0;
    let addRefund = 0;
    let addAdjustment = 0;

    if (input.type === 'Initial Advance' || input.type === 'Additional Advance') {
      addReceived = amountPaise;
    } else if (input.type === 'Partial Refund' || input.type === 'Full Refund') {
      addRefund = amountPaise;
    } else {
      addAdjustment = amountPaise;
    }

    const newBalancePaise = calculateAdvanceBalancePaise(
      sumPaise([totalReceivedPaise, addReceived]),
      sumPaise([totalRefundsPaise, addRefund]),
      sumPaise([totalAdjustmentsPaise, addAdjustment]),
    );

    if (newBalancePaise < 0) {
      const currentBal = calculateAdvanceBalancePaise(
        totalReceivedPaise,
        totalRefundsPaise,
        totalAdjustmentsPaise,
      );
      throw new HttpError(
        400,
        `Refund/adjustment exceeds current advance balance (₹${paiseToRupees(currentBal).toFixed(2)}).`,
        'INSUFFICIENT_ADVANCE_BALANCE',
      );
    }

    const counterSnap = await tx.get(countersRef);
    const advanceSeq =
      (counterSnap.exists ? Number(counterSnap.data()?.advanceSeq ?? 0) : 0) + 1;
    const transactionCode = formatCode('ADV', advanceSeq);

    const advData = {
      id: advRef.id,
      transactionCode,
      userId: uid,
      houseId: tenant.houseId,
      houseCode: tenant.houseCode,
      houseName: tenant.houseName,
      tenantId: tenantRef.id,
      tenantCode: tenant.tenantCode,
      tenantName: tenant.fullName,
      tenancyId: tenant.activeTenancyId ?? null,
      transactionDate: input.transactionDate,
      type: input.type,
      advanceReceivedPaise: addReceived,
      refundPaise: addRefund,
      adjustmentPaise: addAdjustment,
      balanceAfterPaise: newBalancePaise,
      notes: input.notes ?? '',
      createdAt: FieldValue.serverTimestamp(),
      createdAtIso: nowIso,
    };

    tx.set(advRef, advData);
    tx.set(countersRef, { advanceSeq, updatedAtIso: nowIso }, { merge: true });

    return mapAdvanceDoc(advRef.id, advData);
  });
}
