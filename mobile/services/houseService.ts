import { apiClient } from '@/services/api';
import {
  CreateHousePayload,
  House,
  HouseStatus,
  UpdateHousePayload,
} from '@/types/house';

export async function fetchHouses(params?: {
  status?: HouseStatus;
  search?: string;
}): Promise<House[]> {
  const response = await apiClient.get<{ success: boolean; data: House[] }>(
    '/houses',
    { params },
  );
  return response.data.data;
}

export async function fetchHouseById(id: string): Promise<House> {
  const response = await apiClient.get<{ success: boolean; data: House }>(
    `/houses/${encodeURIComponent(id)}`,
  );
  return response.data.data;
}

export async function createHouse(payload: CreateHousePayload): Promise<House> {
  const response = await apiClient.post<{ success: boolean; data: House }>(
    '/houses',
    payload,
  );
  return response.data.data;
}

export async function updateHouse(
  id: string,
  payload: UpdateHousePayload,
): Promise<House> {
  const response = await apiClient.put<{ success: boolean; data: House }>(
    `/houses/${encodeURIComponent(id)}`,
    payload,
  );
  return response.data.data;
}

export async function archiveHouse(id: string): Promise<House> {
  const response = await apiClient.delete<{ success: boolean; data: House }>(
    `/houses/${encodeURIComponent(id)}`,
  );
  return response.data.data;
}
