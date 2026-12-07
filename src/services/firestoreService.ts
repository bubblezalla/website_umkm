import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { CampaignItem, INITIAL_CAMPAIGNS } from '../data/kawanUmkmData';

export interface SupportRecord {
  id: string;
  uid: string;
  donorDisplayName: string;
  campaignId: 'kopi_dusun' | 'batik_sejahtera' | 'umum';
  equipmentName: string;
  scheme: 'donasi' | 'investasi';
  method: 'katalog' | 'qris';
  amount: number;
  status: 'recorded' | 'verified';
  createdAt?: Timestamp;
}

export interface ApplicationRecord {
  id: string;
  uid: string;
  ownerName: string;
  businessName: string;
  equipmentSpec: string;
  fundingScheme: 'donasi' | 'investasi' | 'keduanya';
  estimatedCost: number;
  whatsapp: string;
  reason: string;
  status: 'pending' | 'verified' | 'funded';
  createdAt?: Timestamp;
}

export interface MembershipRecord {
  uid: string;
  fullName: string;
  email: string;
  role: 'umkm' | 'donatur';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export const WHATSAPP_REGEX = /^[0-9+\-\s]{8,20}$/;

export async function fetchPublicCampaigns(): Promise<CampaignItem[]> {
  const path = 'campaigns';
  try {
    const q = query(collection(db, path), limit(10));
    const snap = await getDocs(q);
    if (snap.empty) {
      return INITIAL_CAMPAIGNS;
    }
    const remoteMap = new Map<string, Partial<CampaignItem>>();
    snap.docs.forEach((d) => {
      remoteMap.set(d.id, d.data() as Partial<CampaignItem>);
    });
    return INITIAL_CAMPAIGNS.map((base) => {
      const remote = remoteMap.get(base.id);
      if (!remote) return base;
      return {
        ...base,
        collectedAmount:
          typeof remote.collectedAmount === 'number'
            ? remote.collectedAmount
            : base.collectedAmount,
        supporterCount:
          typeof remote.supporterCount === 'number'
            ? remote.supporterCount
            : base.supporterCount,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function recordSupportPledge(input: {
  uid: string;
  donorDisplayName: string;
  campaignId: 'kopi_dusun' | 'batik_sejahtera' | 'umum';
  equipmentName: string;
  scheme: 'donasi' | 'investasi';
  method: 'katalog' | 'qris';
  amount: number;
}): Promise<string> {
  const safeName = (input.donorDisplayName.trim() || 'Kawan Donatur').slice(0, 80);
  const safeEquipment = input.equipmentName.trim().slice(0, 140);
  const safeAmount = Math.min(500_000_000, Math.max(10_000, Math.round(input.amount)));

  const supportRef = doc(collection(db, 'supports'));
  const batch = writeBatch(db);

  batch.set(supportRef, {
    uid: input.uid,
    donorDisplayName: safeName,
    campaignId: input.campaignId,
    equipmentName: safeEquipment,
    scheme: input.scheme,
    method: input.method,
    amount: safeAmount,
    status: 'recorded',
    createdAt: serverTimestamp(),
  });

  if (input.campaignId === 'kopi_dusun' || input.campaignId === 'batik_sejahtera') {
    const campaignRef = doc(db, 'campaigns', input.campaignId);
    let exists = false;
    try {
      const snap = await getDoc(campaignRef);
      exists = snap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `campaigns/${input.campaignId}`);
    }

    const base = INITIAL_CAMPAIGNS.find((c) => c.id === input.campaignId)!;
    if (!exists) {
      batch.set(campaignRef, {
        id: base.id,
        title: base.title.slice(0, 140),
        umkmName: base.umkmName.slice(0, 100),
        description: base.description.slice(0, 500),
        schemeLabel: base.schemeLabel.slice(0, 140),
        targetAmount: base.targetAmount,
        collectedAmount: base.collectedAmount + safeAmount,
        supporterCount: base.supporterCount + 1,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(campaignRef, {
        collectedAmount: increment(safeAmount),
        supporterCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
    return supportRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'supports');
  }
}

export async function submitEquipmentApplication(input: {
  uid: string;
  ownerName: string;
  businessName: string;
  equipmentSpec: string;
  fundingScheme: 'donasi' | 'investasi' | 'keduanya';
  estimatedCost: number;
  whatsapp: string;
  reason: string;
}): Promise<string> {
  const path = 'applications';
  const cleanWhatsapp = input.whatsapp.trim().slice(0, 24);
  if (!WHATSAPP_REGEX.test(cleanWhatsapp)) {
    throw new Error('Nomor WhatsApp harus berupa 8–20 karakter angka atau tanda + / -.');
  }

  const safeCost = Math.min(1_000_000_000, Math.max(100_000, Math.round(input.estimatedCost)));
  const safeReason = (input.reason.trim() || 'Peningkatan kapasitas produksi UMKM lokal.').slice(0, 1000);

  try {
    const docRef = await addDoc(collection(db, path), {
      uid: input.uid,
      ownerName: input.ownerName.trim().slice(0, 100),
      businessName: input.businessName.trim().slice(0, 120),
      equipmentSpec: input.equipmentSpec.trim().slice(0, 200),
      fundingScheme: input.fundingScheme,
      estimatedCost: safeCost,
      whatsapp: cleanWhatsapp,
      reason: safeReason,
      status: 'pending',
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveCommunityMembership(input: {
  uid: string;
  fullName: string;
  email: string;
  role: 'umkm' | 'donatur';
}): Promise<void> {
  const path = `memberships/${input.uid}`;
  const ref = doc(db, 'memberships', input.uid);
  const safeName = input.fullName.trim().slice(0, 100);
  const safeEmail = input.email.trim().slice(0, 150);

  let alreadyExists = false;
  try {
    const snap = await getDoc(ref);
    alreadyExists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  try {
    if (!alreadyExists) {
      await setDoc(ref, {
        uid: input.uid,
        fullName: safeName,
        email: safeEmail,
        role: input.role,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        fullName: safeName,
        email: safeEmail,
        role: input.role,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserRecords(uid: string): Promise<{
  supports: SupportRecord[];
  applications: ApplicationRecord[];
  membership: MembershipRecord | null;
}> {
  let supports: SupportRecord[] = [];
  let applications: ApplicationRecord[] = [];
  let membership: MembershipRecord | null = null;

  try {
    const supportsQuery = query(
      collection(db, 'supports'),
      where('uid', '==', uid),
      limit(20)
    );
    const snap = await getDocs(supportsQuery);
    supports = snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<SupportRecord, 'id'>),
      }))
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'supports');
  }

  try {
    const appsQuery = query(
      collection(db, 'applications'),
      where('uid', '==', uid),
      limit(20)
    );
    const snap = await getDocs(appsQuery);
    applications = snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ApplicationRecord, 'id'>),
      }))
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'applications');
  }

  try {
    const memSnap = await getDoc(doc(db, 'memberships', uid));
    if (memSnap.exists()) {
      membership = memSnap.data() as MembershipRecord;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `memberships/${uid}`);
  }

  return { supports, applications, membership };
}
