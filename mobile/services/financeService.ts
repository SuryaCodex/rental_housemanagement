import { apiClient } from '@/services/api';
import {
  AdvanceTransaction,
  AdvanceType,
  PaymentMethod,
  PaymentRecord,
  RentPaymentStatus,
  RentRecord,
} from '@/types/finance';

export async function fetchRentRecords(params?: {
  houseId?: string;
  tenantId?: string;
  month?: number;
  year?: number;
  status?: RentPaymentStatus;
}): Promise<RentRecord[]> {
  const res = await apiClient.get<{ success: boolean; data: RentRecord[] }>('/rent', {
    params,
  });
  return res.data.data;
}

export async function createRentRecord(payload: {
  tenancyId: string;
  rentMonth: number;
  rentYear: number;
  dueDate?: string;
  rentAmount?: number;
  notes?: string;
}): Promise<RentRecord> {
  const res = await apiClient.post<{ success: boolean; data: RentRecord }>(
    '/rent',
    payload,
  );
  return res.data.data;
}

export async function fetchPayments(params?: {
  houseId?: string;
  tenantId?: string;
  month?: number;
  year?: number;
}): Promise<PaymentRecord[]> {
  const res = await apiClient.get<{ success: boolean; data: PaymentRecord[] }>(
    '/payments',
    { params },
  );
  return res.data.data;
}

export async function createPayment(payload: {
  rentRecordId: string;
  paymentDate: string;
  amountReceived: number;
  paymentMethod: PaymentMethod;
  referenceNumber?: string;
  notes?: string;
}): Promise<{ payment: PaymentRecord; rentRecord: RentRecord }> {
  const res = await apiClient.post<{
    success: boolean;
    data: { payment: PaymentRecord; rentRecord: RentRecord };
  }>('/payments', payload);
  return res.data.data;
}

export async function reversePayment(
  paymentId: string,
  payload: { reason: string; paymentDate?: string },
): Promise<{ reversal: PaymentRecord; rentRecord: RentRecord }> {
  const res = await apiClient.post<{
    success: boolean;
    data: { reversal: PaymentRecord; rentRecord: RentRecord };
  }>(`/payments/${encodeURIComponent(paymentId)}/reverse`, payload);
  return res.data.data;
}

export async function fetchAdvanceTransactions(params?: {
  houseId?: string;
  tenantId?: string;
}): Promise<AdvanceTransaction[]> {
  const res = await apiClient.get<{
    success: boolean;
    data: AdvanceTransaction[];
  }>('/advance', { params });
  return res.data.data;
}

export async function createAdvanceTransaction(payload: {
  tenantId: string;
  transactionDate: string;
  type: AdvanceType;
  amount: number;
  notes?: string;
}): Promise<AdvanceTransaction> {
  const res = await apiClient.post<{
    success: boolean;
    data: AdvanceTransaction;
  }>('/advance', payload);
  return res.data.data;
}
