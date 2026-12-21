import { apiClient } from '@/services/api';
import { DashboardSummary, MonthlyReportSummary } from '@/types/report';

export async function fetchDashboardSummary(params?: {
  month?: number;
  year?: number;
  houseId?: string;
}): Promise<DashboardSummary> {
  const res = await apiClient.get<{ success: boolean; data: DashboardSummary }>(
    '/reports/dashboard',
    { params },
  );
  return res.data.data;
}

export async function fetchMonthlyReport(params?: {
  month?: number;
  year?: number;
  houseId?: string;
}): Promise<MonthlyReportSummary> {
  const res = await apiClient.get<{
    success: boolean;
    data: MonthlyReportSummary;
  }>('/reports/monthly', { params });
  return res.data.data;
}
