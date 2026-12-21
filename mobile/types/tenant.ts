export type OccupancyStatus = 'Active' | 'Moved Out';

export interface Tenancy {
  id: string;
  userId: string;
  houseId: string;
  houseCode: string;
  houseName: string;
  tenantId: string;
  tenantCode: string;
  tenantName: string;
  joiningDate: string;
  moveOutDate: string | null;
  agreedMonthlyRentPaise: number;
  agreedMonthlyRent: number;
  status: 'Active' | 'Ended';
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Tenant {
  id: string;
  userId: string;
  tenantCode: string;
  fullName: string;
  mobile: string;
  email: string;
  houseId: string;
  houseCode: string;
  houseName: string;
  activeTenancyId: string | null;
  joiningDate: string;
  moveOutDate: string | null;
  agreedMonthlyRentPaise: number;
  agreedMonthlyRent: number;
  advancePaidPaise: number;
  advancePaid: number;
  occupancyStatus: OccupancyStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTenantPayload {
  fullName: string;
  mobile: string;
  email?: string;
  houseId: string;
  joiningDate: string;
  agreedMonthlyRent: number;
  advancePaid: number;
  notes?: string;
}

export interface UpdateTenantPayload {
  fullName?: string;
  mobile?: string;
  email?: string;
  agreedMonthlyRent?: number;
  notes?: string;
}
