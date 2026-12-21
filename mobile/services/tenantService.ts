import { apiClient } from '@/services/api';
import {
  CreateTenantPayload,
  OccupancyStatus,
  Tenancy,
  Tenant,
  UpdateTenantPayload,
} from '@/types/tenant';

export async function fetchTenants(params?: {
  status?: OccupancyStatus;
  houseId?: string;
  search?: string;
}): Promise<Tenant[]> {
  const response = await apiClient.get<{ success: boolean; data: Tenant[] }>(
    '/tenants',
    { params },
  );
  return response.data.data;
}

export async function fetchTenantById(
  id: string,
): Promise<{ tenant: Tenant; tenancies: Tenancy[] }> {
  const response = await apiClient.get<{
    success: boolean;
    data: { tenant: Tenant; tenancies: Tenancy[] };
  }>(`/tenants/${encodeURIComponent(id)}`);
  return response.data.data;
}

export async function createTenant(payload: CreateTenantPayload): Promise<Tenant> {
  const response = await apiClient.post<{ success: boolean; data: Tenant }>(
    '/tenants',
    payload,
  );
  return response.data.data;
}

export async function updateTenant(
  id: string,
  payload: UpdateTenantPayload,
): Promise<Tenant> {
  const response = await apiClient.put<{ success: boolean; data: Tenant }>(
    `/tenants/${encodeURIComponent(id)}`,
    payload,
  );
  return response.data.data;
}

export async function moveOutTenant(
  id: string,
  payload?: { moveOutDate?: string; notes?: string },
): Promise<Tenant> {
  const response = await apiClient.post<{ success: boolean; data: Tenant }>(
    `/tenants/${encodeURIComponent(id)}/move-out`,
    payload ?? {},
  );
  return response.data.data;
}
