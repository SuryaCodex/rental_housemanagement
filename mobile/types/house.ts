export type HouseStatus = 'Vacant' | 'Occupied' | 'Archived';

export interface House {
  id: string;
  userId: string;
  houseCode: string;
  houseName: string;
  location: string;
  address: string;
  monthlyRentPaise: number;
  monthlyRent: number;
  defaultAdvancePaise: number;
  defaultAdvance: number;
  rooms: number | null;
  description: string;
  status: HouseStatus;
  activeTenancyId: string | null;
  activeTenantId: string | null;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface HouseFormValues {
  houseName: string;
  location: string;
  address: string;
  monthlyRent: string;
  defaultAdvance: string;
  rooms: string;
  description: string;
  houseCode: string;
}

export interface CreateHousePayload {
  houseName: string;
  location: string;
  address: string;
  monthlyRent: number;
  defaultAdvance: number;
  rooms?: number | null;
  description?: string;
  houseCode?: string;
}

export interface UpdateHousePayload {
  houseName?: string;
  location?: string;
  address?: string;
  monthlyRent?: number;
  defaultAdvance?: number;
  rooms?: number | null;
  description?: string;
  status?: 'Vacant' | 'Archived';
}
