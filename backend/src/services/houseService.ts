import { FieldValue } from 'firebase-admin/firestore';

import { getAdminDb } from '../config/firebase';
import { HttpError } from '../utils/httpError';
import { paiseToRupees, rupeesToPaise } from '../utils/money';
import {
  CreateHouseInput,
  HouseStatus,
  UpdateHouseInput,
} from '../validators/houseValidator';

export interface HouseRecord {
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

function housesCollection(uid: string) {
  return getAdminDb().collection('users').doc(uid).collection('houses');
}

function metaCollection(uid: string) {
  return getAdminDb().collection('users').doc(uid).collection('meta');
}

function formatHouseCode(num: number): string {
  return `H${String(num).padStart(3, '0')}`;
}

function mapDocToHouse(id: string, data: FirebaseFirestore.DocumentData): HouseRecord {
  const monthlyRentPaise =
    typeof data.monthlyRentPaise === 'number' ? data.monthlyRentPaise : 0;
  const defaultAdvancePaise =
    typeof data.defaultAdvancePaise === 'number' ? data.defaultAdvancePaise : 0;

  return {
    id,
    userId: String(data.userId ?? ''),
    houseCode: String(data.houseCode ?? ''),
    houseName: String(data.houseName ?? ''),
    location: String(data.location ?? ''),
    address: String(data.address ?? ''),
    monthlyRentPaise,
    monthlyRent: paiseToRupees(monthlyRentPaise),
    defaultAdvancePaise,
    defaultAdvance: paiseToRupees(defaultAdvancePaise),
    rooms: typeof data.rooms === 'number' ? data.rooms : null,
    description: typeof data.description === 'string' ? data.description : '',
    status: (data.status as HouseStatus) ?? 'Vacant',
    activeTenancyId:
      typeof data.activeTenancyId === 'string' ? data.activeTenancyId : null,
    activeTenantId:
      typeof data.activeTenantId === 'string' ? data.activeTenantId : null,
    createdAt: typeof data.createdAtIso === 'string' ? data.createdAtIso : '',
    updatedAt: typeof data.updatedAtIso === 'string' ? data.updatedAtIso : '',
    archivedAt: typeof data.archivedAtIso === 'string' ? data.archivedAtIso : null,
  };
}

export async function listHouses(
  uid: string,
  filters: { status?: HouseStatus; search?: string },
): Promise<HouseRecord[]> {
  let query: FirebaseFirestore.Query = housesCollection(uid);

  if (filters.status) {
    query = query.where('status', '==', filters.status);
  }

  const snapshot = await query.get();
  let items = snapshot.docs.map((doc) => mapDocToHouse(doc.id, doc.data()));

  // Sort deterministically by House ID (H001, H002, ...)
  items.sort((a, b) => a.houseCode.localeCompare(b.houseCode, undefined, { numeric: true }));

  if (filters.search) {
    const q = filters.search.toLowerCase();
    items = items.filter(
      (h) =>
        h.houseCode.toLowerCase().includes(q) ||
        h.houseName.toLowerCase().includes(q) ||
        h.location.toLowerCase().includes(q) ||
        h.address.toLowerCase().includes(q),
    );
  }

  return items;
}

export async function getHouseById(uid: string, houseId: string): Promise<HouseRecord> {
  const doc = await housesCollection(uid).doc(houseId).get();
  if (!doc.exists) {
    throw new HttpError(404, 'House not found.', 'HOUSE_NOT_FOUND');
  }
  const data = doc.data()!;
  if (data.userId !== uid) {
    throw new HttpError(403, 'Forbidden access to house record.', 'FORBIDDEN');
  }
  return mapDocToHouse(doc.id, data);
}

/**
 * Creates a house inside a Firestore transaction to guarantee unique House IDs
 * per user account (auto-generated H001, H002... or validated custom ID).
 */
export async function createHouse(
  uid: string,
  input: CreateHouseInput,
): Promise<HouseRecord> {
  const db = getAdminDb();
  const countersRef = metaCollection(uid).doc('counters');
  const newHouseRef = housesCollection(uid).doc();
  const nowIso = new Date().toISOString();

  const monthlyRentPaise = rupeesToPaise(input.monthlyRent);
  const defaultAdvancePaise = rupeesToPaise(input.defaultAdvance);

  const created = await db.runTransaction(async (tx) => {
    const counterSnap = await tx.get(countersRef);
    const currentSeq = counterSnap.exists
      ? Number(counterSnap.data()?.houseSeq ?? 0)
      : 0;

    let houseCode = input.houseCode;
    let nextSeq = currentSeq;

    if (houseCode) {
      const lockRef = metaCollection(uid).doc(`houseCode_${houseCode}`);
      const lockSnap = await tx.get(lockRef);
      if (lockSnap.exists) {
        throw new HttpError(
          409,
          `House ID "${houseCode}" already exists in your account.`,
          'DUPLICATE_HOUSE_ID',
        );
      }
      tx.set(lockRef, {
        houseId: newHouseRef.id,
        houseCode,
        userId: uid,
        createdAtIso: nowIso,
      });
    } else {
      // Find next unused auto-generated code (H001, H002, ...)
      let candidate = '';
      for (let attempt = 0; attempt < 50; attempt += 1) {
        nextSeq += 1;
        candidate = formatHouseCode(nextSeq);
        const lockRef = metaCollection(uid).doc(`houseCode_${candidate}`);
        const lockSnap = await tx.get(lockRef);
        if (!lockSnap.exists) {
          houseCode = candidate;
          tx.set(lockRef, {
            houseId: newHouseRef.id,
            houseCode,
            userId: uid,
            createdAtIso: nowIso,
          });
          break;
        }
      }
      if (!houseCode) {
        throw new HttpError(
          500,
          'Could not generate a unique House ID. Please try again.',
          'HOUSE_ID_GENERATION_FAILED',
        );
      }
      tx.set(
        countersRef,
        {
          houseSeq: nextSeq,
          updatedAtIso: nowIso,
        },
        { merge: true },
      );
    }

    const docData = {
      id: newHouseRef.id,
      userId: uid,
      houseCode,
      houseName: input.houseName,
      location: input.location,
      address: input.address,
      monthlyRentPaise,
      defaultAdvancePaise,
      rooms: input.rooms ?? null,
      description: input.description ?? '',
      status: 'Vacant' as HouseStatus,
      activeTenancyId: null,
      activeTenantId: null,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      archivedAtIso: null,
    };

    tx.set(newHouseRef, docData);
    return mapDocToHouse(newHouseRef.id, docData);
  });

  return created;
}

export async function updateHouse(
  uid: string,
  houseId: string,
  input: UpdateHouseInput,
): Promise<HouseRecord> {
  const houseRef = housesCollection(uid).doc(houseId);
  const snapshot = await houseRef.get();

  if (!snapshot.exists) {
    throw new HttpError(404, 'House not found.', 'HOUSE_NOT_FOUND');
  }

  const existing = snapshot.data()!;
  if (existing.userId !== uid) {
    throw new HttpError(403, 'Forbidden access to house record.', 'FORBIDDEN');
  }

  if (input.status === 'Archived' && existing.status === 'Occupied') {
    throw new HttpError(
      400,
      'Cannot archive an occupied house. Move out the active tenant first.',
      'HOUSE_OCCUPIED',
    );
  }

  const nowIso = new Date().toISOString();
  const updates: Record<string, unknown> = {
    updatedAt: FieldValue.serverTimestamp(),
    updatedAtIso: nowIso,
  };

  if (input.houseName !== undefined) updates.houseName = input.houseName;
  if (input.location !== undefined) updates.location = input.location;
  if (input.address !== undefined) updates.address = input.address;
  if (input.monthlyRent !== undefined) {
    updates.monthlyRentPaise = rupeesToPaise(input.monthlyRent);
  }
  if (input.defaultAdvance !== undefined) {
    updates.defaultAdvancePaise = rupeesToPaise(input.defaultAdvance);
  }
  if (input.rooms !== undefined) updates.rooms = input.rooms;
  if (input.description !== undefined) updates.description = input.description;
  if (input.status !== undefined) {
    updates.status = input.status;
    updates.archivedAtIso = input.status === 'Archived' ? nowIso : null;
  }

  await houseRef.update(updates);
  const updatedSnap = await houseRef.get();
  return mapDocToHouse(updatedSnap.id, updatedSnap.data()!);
}

/**
 * Archives a house instead of permanently deleting it, preserving complete
 * historical tenant, rent, and payment records.
 */
export async function archiveHouse(uid: string, houseId: string): Promise<HouseRecord> {
  return updateHouse(uid, houseId, { status: 'Archived' });
}
