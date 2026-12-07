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
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { CampaignItem, INITIAL_CAMPAIGNS } from '../data/kawanUmkmData';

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
  campaignId: 'kopi_dusun' | 'batik_sejahtera' | 'umum';
  equipmentName: string;
  scheme: 'donasi' | 'investasi';
  method: 'katalog' | 'qris';
  amount: number;
}): Promise<string> {
  const safeEquipment = input.equipmentName.trim().slice(0, 140);
  const safeAmount = Math.min(500_000_000, Math.max(10_000, Math.round(input.amount)));

  const supportRef = doc(collection(db, 'supports'));
  const batch = writeBatch(db);

  batch.set(supportRef, {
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
  fullName: string;
  email: string;
  role: 'umkm' | 'donatur';
}): Promise<string> {
  const path = 'memberships';
  const safeName = input.fullName.trim().slice(0, 100);
  const safeEmail = input.email.trim().slice(0, 150);

  try {
    const docRef = await addDoc(collection(db, path), {
      fullName: safeName,
      email: safeEmail,
      role: input.role,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
