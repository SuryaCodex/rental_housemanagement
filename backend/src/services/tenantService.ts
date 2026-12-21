import { FieldValue } from 'firebase-admin/firestore';

import { getAdminDb } from '../config/firebase';
import { getTodayIso } from '../utils/dateUtils';
import { HttpError } from '../utils/httpError';
import { paiseToRupees, rupeesToPaise } from '../utils/money';
import {
  CreateTenantInput,
  MoveOutInput,
  OccupancyStatus,
  UpdateTenantInput,
} from '../validators/tenantValidator';

export interface TenancyRecord {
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

export interface TenantRecord {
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

function userDoc(uid: string) {
  return getAdminDb().collection('users').doc(uid);
}

function formatCode(prefix: string, num: number): string {
  return `${prefix}${String(num).padStart(3, '0')}`;
}

function mapTenant(id: string, data: FirebaseFirestore.DocumentData): TenantRecord {
  const agreedMonthlyRentPaise =
    typeof data.agreedMonthlyRentPaise === 'number' ? data.agreedMonthlyRentPaise : 0;
  const advancePaidPaise =
    typeof data.advancePaidPaise === 'number' ? data.advancePaidPaise : 0;

  return {
    id,
    userId: String(data.userId ?? ''),
    tenantCode: String(data.tenantCode ?? ''),
    fullName: String(data.fullName ?? ''),
    mobile: String(data.mobile ?? ''),
    email: typeof data.email === 'string' ? data.email : '',
    houseId: String(data.houseId ?? ''),
    houseCode: String(data.houseCode ?? ''),
    houseName: String(data.houseName ?? ''),
    activeTenancyId:
      typeof data.activeTenancyId === 'string' ? data.activeTenancyId : null,
    joiningDate: String(data.joiningDate ?? ''),
    moveOutDate: typeof data.moveOutDate === 'string' ? data.moveOutDate : null,
    agreedMonthlyRentPaise,
    agreedMonthlyRent: paiseToRupees(agreedMonthlyRentPaise),
    advancePaidPaise,
    advancePaid: paiseToRupees(advancePaidPaise),
    occupancyStatus: (data.occupancyStatus as OccupancyStatus) ?? 'Active',
    notes: typeof data.notes === 'string' ? data.notes : '',
    createdAt: typeof data.createdAtIso === 'string' ? data.createdAtIso : '',
    updatedAt: typeof data.updatedAtIso === 'string' ? data.updatedAtIso : '',
  };
}

function mapTenancy(id: string, data: FirebaseFirestore.DocumentData): TenancyRecord {
  const agreedMonthlyRentPaise =
    typeof data.agreedMonthlyRentPaise === 'number' ? data.agreedMonthlyRentPaise : 0;
  return {
    id,
    userId: String(data.userId ?? ''),
    houseId: String(data.houseId ?? ''),
    houseCode: String(data.houseCode ?? ''),
    houseName: String(data.houseName ?? ''),
    tenantId: String(data.tenantId ?? ''),
    tenantCode: String(data.tenantCode ?? ''),
    tenantName: String(data.tenantName ?? ''),
    joiningDate: String(data.joiningDate ?? ''),
    moveOutDate: typeof data.moveOutDate === 'string' ? data.moveOutDate : null,
    agreedMonthlyRentPaise,
    agreedMonthlyRent: paiseToRupees(agreedMonthlyRentPaise),
    status: data.status === 'Ended' ? 'Ended' : 'Active',
    notes: typeof data.notes === 'string' ? data.notes : '',
    createdAt: typeof data.createdAtIso === 'string' ? data.createdAtIso : '',
    updatedAt: typeof data.updatedAtIso === 'string' ? data.updatedAtIso : '',
  };
}

export async function listTenants(
  uid: string,
  filters: { status?: OccupancyStatus; houseId?: string; search?: string },
): Promise<TenantRecord[]> {
  let query: FirebaseFirestore.Query = userDoc(uid).collection('tenants');

  if (filters.status) {
    query = query.where('occupancyStatus', '==', filters.status);
  }
  if (filters.houseId) {
    query = query.where('houseId', '==', filters.houseId);
  }

  const snapshot = await query.get();
  let items = snapshot.docs.map((doc) => mapTenant(doc.id, doc.data()));

  items.sort((a, b) =>
    a.tenantCode.localeCompare(b.tenantCode, undefined, { numeric: true }),
  );

  if (filters.search) {
    const q = filters.search.toLowerCase();
    items = items.filter(
      (t) =>
        t.tenantCode.toLowerCase().includes(q) ||
        t.fullName.toLowerCase().includes(q) ||
        t.mobile.toLowerCase().includes(q) ||
        t.houseCode.toLowerCase().includes(q) ||
        t.houseName.toLowerCase().includes(q),
    );
  }

  return items;
}

export async function getTenantWithHistory(
  uid: string,
  tenantId: string,
): Promise<{ tenant: TenantRecord; tenancies: TenancyRecord[] }> {
  const tenantRef = userDoc(uid).collection('tenants').doc(tenantId);
  const tenantSnap = await tenantRef.get();
  if (!tenantSnap.exists) {
    throw new HttpError(404, 'Tenant not found.', 'TENANT_NOT_FOUND');
  }
  const data = tenantSnap.data()!;
  if (data.userId !== uid) {
    throw new HttpError(403, 'Forbidden access to tenant record.', 'FORBIDDEN');
  }

  const tenanciesSnap = await userDoc(uid)
    .collection('tenancies')
    .where('tenantId', '==', tenantId)
    .get();

  const tenancies = tenanciesSnap.docs
    .map((doc) => mapTenancy(doc.id, doc.data()))
    .sort((a, b) => b.joiningDate.localeCompare(a.joiningDate));

  return {
    tenant: mapTenant(tenantSnap.id, data),
    tenancies,
  };
}

/**
 * Atomic move-in transaction:
 * 1. Verifies house exists, belongs to user, is not Archived, and is NOT already Occupied.
 * 2. Generates unique Tenant ID (T001, T002...).
 * 3. Creates Tenant doc + Tenancy doc.
 * 4. If advancePaid > 0, logs initial entry in advance_transactions (append-only ledger).
 * 5. Marks house status = 'Occupied' with activeTenantId & activeTenancyId.
 */
export async function createTenantAndMoveIn(
  uid: string,
  input: CreateTenantInput,
): Promise<TenantRecord> {
  const db = getAdminDb();
  const root = userDoc(uid);
  const houseRef = root.collection('houses').doc(input.houseId);
  const countersRef = root.collection('meta').doc('counters');
  const tenantRef = root.collection('tenants').doc();
  const tenancyRef = root.collection('tenancies').doc();
  const advanceRef = root.collection('advance_transactions').doc();

  const nowIso = new Date().toISOString();
  const agreedMonthlyRentPaise = rupeesToPaise(input.agreedMonthlyRent);
  const advancePaidPaise = rupeesToPaise(input.advancePaid ?? 0);

  return db.runTransaction(async (tx) => {
    const houseSnap = await tx.get(houseRef);
    if (!houseSnap.exists) {
      throw new HttpError(404, 'Selected house not found.', 'HOUSE_NOT_FOUND');
    }
    const house = houseSnap.data()!;
    if (house.userId !== uid) {
      throw new HttpError(403, 'Forbidden access to house.', 'FORBIDDEN');
    }
    if (house.status === 'Archived') {
      throw new HttpError(
        400,
        'Cannot assign a tenant to an archived house.',
        'HOUSE_ARCHIVED',
      );
    }
    if (house.status === 'Occupied' || house.activeTenancyId) {
      throw new HttpError(
        409,
        `House ${house.houseCode} already has an active tenant. Move out the current tenant first.`,
        'HOUSE_ALREADY_OCCUPIED',
      );
    }

    const counterSnap = await tx.get(countersRef);
    const tenantSeq = (counterSnap.exists ? Number(counterSnap.data()?.tenantSeq ?? 0) : 0) + 1;
    const advanceSeq =
      advancePaidPaise > 0
        ? (counterSnap.exists ? Number(counterSnap.data()?.advanceSeq ?? 0) : 0) + 1
        : counterSnap.exists
          ? Number(counterSnap.data()?.advanceSeq ?? 0)
          : 0;

    const tenantCode = formatCode('T', tenantSeq);
    const houseCode = String(house.houseCode ?? '');
    const houseName = String(house.houseName ?? '');

    const tenantData = {
      id: tenantRef.id,
      userId: uid,
      tenantCode,
      fullName: input.fullName,
      mobile: input.mobile,
      email: input.email ?? '',
      houseId: houseRef.id,
      houseCode,
      houseName,
      activeTenancyId: tenancyRef.id,
      joiningDate: input.joiningDate,
      moveOutDate: null,
      agreedMonthlyRentPaise,
      advancePaidPaise,
      occupancyStatus: 'Active' as OccupancyStatus,
      notes: input.notes ?? '',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };

    const tenancyData = {
      id: tenancyRef.id,
      userId: uid,
      houseId: houseRef.id,
      houseCode,
      houseName,
      tenantId: tenantRef.id,
      tenantCode,
      tenantName: input.fullName,
      joiningDate: input.joiningDate,
      moveOutDate: null,
      agreedMonthlyRentPaise,
      status: 'Active',
      notes: input.notes ?? '',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };

    tx.set(tenantRef, tenantData);
    tx.set(tenancyRef, tenancyData);

    // Record initial advance deposit independently in the advance ledger
    if (advancePaidPaise > 0) {
      const transactionCode = formatCode('ADV', advanceSeq);
      tx.set(advanceRef, {
        id: advanceRef.id,
        transactionCode,
        userId: uid,
        houseId: houseRef.id,
        houseCode,
        houseName,
        tenantId: tenantRef.id,
        tenantCode,
        tenantName: input.fullName,
        tenancyId: tenancyRef.id,
        transactionDate: input.joiningDate,
        type: 'Initial Advance',
        advanceReceivedPaise: advancePaidPaise,
        refundPaise: 0,
        adjustmentPaise: 0,
        balanceAfterPaise: advancePaidPaise,
        notes: `Initial advance deposit recorded on joining (${houseCode}).`,
        createdAt: FieldValue.serverTimestamp(),
        createdAtIso: nowIso,
      });
    }

    tx.update(houseRef, {
      status: 'Occupied',
      activeTenancyId: tenancyRef.id,
      activeTenantId: tenantRef.id,
      updatedAt: FieldValue.serverTimestamp(),
      updatedAtIso: nowIso,
    });

    tx.set(
      countersRef,
      {
        tenantSeq,
        advanceSeq,
        updatedAtIso: nowIso,
      },
      { merge: true },
    );

    return mapTenant(tenantRef.id, tenantData);
  });
}

export async function updateTenant(
  uid: string,
  tenantId: string,
  input: UpdateTenantInput,
): Promise<TenantRecord> {
  const db = getAdminDb();
  const tenantRef = userDoc(uid).collection('tenants').doc(tenantId);

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(tenantRef);
    if (!snap.exists) {
      throw new HttpError(404, 'Tenant not found.', 'TENANT_NOT_FOUND');
    }
    const existing = snap.data()!;
    if (existing.userId !== uid) {
      throw new HttpError(403, 'Forbidden access to tenant record.', 'FORBIDDEN');
    }

    const nowIso = new Date().toISOString();
    const updates: Record<string, unknown> = {
      updatedAt: FieldValue.serverTimestamp(),
      updatedAtIso: nowIso,
    };

    if (input.fullName !== undefined) updates.fullName = input.fullName;
    if (input.mobile !== undefined) updates.mobile = input.mobile;
    if (input.email !== undefined) updates.email = input.email;
    if (input.notes !== undefined) updates.notes = input.notes;
    if (input.agreedMonthlyRent !== undefined) {
      updates.agreedMonthlyRentPaise = rupeesToPaise(input.agreedMonthlyRent);
    }

    tx.update(tenantRef, updates);

    // Keep active tenancy's display name & current agreed rent synced (old rent_records remain untouched!)
    if (existing.activeTenancyId) {
      const tenancyRef = userDoc(uid)
        .collection('tenancies')
        .doc(String(existing.activeTenancyId));
      const tenancyUpdates: Record<string, unknown> = {
        updatedAt: FieldValue.serverTimestamp(),
        updatedAtIso: nowIso,
      };
      if (input.fullName !== undefined) tenancyUpdates.tenantName = input.fullName;
      if (input.agreedMonthlyRent !== undefined) {
        tenancyUpdates.agreedMonthlyRentPaise = rupeesToPaise(input.agreedMonthlyRent);
      }
      tx.update(tenancyRef, tenancyUpdates);
    }

    return mapTenant(tenantId, { ...existing, ...updates });
  });
}

/**
 * Safe move-out transaction: preserves complete tenant, tenancy, rent, payment,
 * and advance history while releasing the house back to Vacant.
 */
export async function moveOutTenant(
  uid: string,
  tenantId: string,
  input: MoveOutInput,
): Promise<TenantRecord> {
  const db = getAdminDb();
  const root = userDoc(uid);
  const tenantRef = root.collection('tenants').doc(tenantId);
  const nowIso = new Date().toISOString();
  const moveOutDate = input.moveOutDate ?? getTodayIso();

  return db.runTransaction(async (tx) => {
    const tenantSnap = await tx.get(tenantRef);
    if (!tenantSnap.exists) {
      throw new HttpError(404, 'Tenant not found.', 'TENANT_NOT_FOUND');
    }
    const existing = tenantSnap.data()!;
    if (existing.userId !== uid) {
      throw new HttpError(403, 'Forbidden access to tenant record.', 'FORBIDDEN');
    }
    if (existing.occupancyStatus === 'Moved Out') {
      throw new HttpError(400, 'Tenant has already moved out.', 'ALREADY_MOVED_OUT');
    }

    if (typeof existing.joiningDate === 'string' && moveOutDate < existing.joiningDate) {
      throw new HttpError(
        400,
        'Move-out date cannot be earlier than joining date.',
        'INVALID_MOVE_OUT_DATE',
      );
    }

    const updatedNotes = input.notes
      ? [existing.notes, input.notes].filter(Boolean).join(' | ')
      : existing.notes ?? '';

    const tenantUpdates = {
      occupancyStatus: 'Moved Out' as OccupancyStatus,
      moveOutDate,
      activeTenancyId: null,
      notes: updatedNotes,
      updatedAt: FieldValue.serverTimestamp(),
      updatedAtIso: nowIso,
    };

    tx.update(tenantRef, tenantUpdates);

    if (existing.activeTenancyId) {
      const tenancyRef = root
        .collection('tenancies')
        .doc(String(existing.activeTenancyId));
      tx.update(tenancyRef, {
        status: 'Ended',
        moveOutDate,
        updatedAt: FieldValue.serverTimestamp(),
        updatedAtIso: nowIso,
      });
    }

    if (existing.houseId) {
      const houseRef = root.collection('houses').doc(String(existing.houseId));
      const houseSnap = await tx.get(houseRef);
      if (houseSnap.exists && houseSnap.data()?.activeTenantId === tenantId) {
        tx.update(houseRef, {
          status: 'Vacant',
          activeTenancyId: null,
          activeTenantId: null,
          updatedAt: FieldValue.serverTimestamp(),
          updatedAtIso: nowIso,
        });
      }
    }

    return mapTenant(tenantId, { ...existing, ...tenantUpdates });
  });
}
