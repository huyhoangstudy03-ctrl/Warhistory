import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { formatSimDate } from '../game/simulation';
import { GameState } from '../types/game';

export interface CloudBackupRecord {
  id: string;
  slotName: string;
  countryId: string;
  countryName: string;
  leaderName: string;
  simDateStr: string;
  totalDays: number;
  treasury: number;
  gdpB: number;
  updatedAtMs: number;
  saveData: GameState;
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
  return cleaned || `slot_${Date.now()}`;
}

export function sanitizeForFirestore(val: unknown): unknown {
  if (val === null || val === undefined) return null;
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : 0;
  }
  if (typeof val === 'string' || typeof val === 'boolean') {
    return val;
  }
  if (Array.isArray(val)) {
    return val.map((item) => sanitizeForFirestore(item));
  }
  if (typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = sanitizeForFirestore(v);
      }
    }
    return out;
  }
  return null;
}

function toCompactSavePayload(state: GameState): Record<string, unknown> {
  const trimmed: GameState = {
    ...state,
    news: Array.isArray(state.news) ? state.news.slice(0, 40) : [],
    securityResolutions: Array.isArray(state.securityResolutions)
      ? state.securityResolutions.slice(0, 25)
      : [],
  };
  return sanitizeForFirestore(trimmed) as Record<string, unknown>;
}

export function subscribeAuthState(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  await ensureUserProfile(cred.user);
  return cred.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function ensureUserProfile(user: User): Promise<void> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const optionalFields: Record<string, string> = {};
  if (user.email) optionalFields.email = user.email.slice(0, 256);
  if (user.displayName) optionalFields.displayName = user.displayName.slice(0, 128);
  if (user.photoURL) optionalFields.photoURL = user.photoURL.slice(0, 512);

  let exists = false;
  try {
    const snap = await getDoc(userRef);
    exists = snap.exists();
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  try {
    if (exists) {
      await updateDoc(userRef, {
        ...optionalFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(userRef, {
        uid: user.uid,
        ...optionalFields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, exists ? OperationType.UPDATE : OperationType.CREATE, userPath);
  }
}

export async function listCloudBackups(uid: string): Promise<CloudBackupRecord[]> {
  const path = `users/${uid}/backups`;
  try {
    const q = query(
      collection(db, 'users', uid, 'backups'),
      where('ownerUid', '==', uid),
      limit(12),
    );
    const snap = await getDocs(q);
    const items: CloudBackupRecord[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      const ts = data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : Date.now();
      items.push({
        id: docSnap.id,
        slotName: String(data.slotName || docSnap.id),
        countryId: String(data.countryId || '704'),
        countryName: String(data.countryName || 'Quốc gia'),
        leaderName: String(data.leaderName || ''),
        simDateStr: String(data.simDateStr || ''),
        totalDays: Number(data.totalDays || 0),
        treasury: Number(data.treasury || 0),
        gdpB: Number(data.gdpB || 0),
        updatedAtMs: ts,
        saveData: data.saveData as GameState,
      });
    });
    return items.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveCloudBackup(
  user: User,
  slotId: string,
  slotName: string,
  state: GameState,
): Promise<void> {
  await ensureUserProfile(user);

  const safeSlotId = sanitizeId(slotId);
  const path = `users/${user.uid}/backups/${safeSlotId}`;
  const slotRef = doc(db, 'users', user.uid, 'backups', safeSlotId);
  const playerCountry = state.countries[state.playerCountryId];
  const countryId = sanitizeId(state.playerCountryId || '704').slice(0, 16);
  const countryName = (playerCountry?.nameVi || 'Quốc gia').slice(0, 100);
  const leaderName = (state.playerLeaderName || 'Lãnh đạo').slice(0, 100);
  const cleanSlotName = (slotName.trim() || `${countryName} (${formatSimDate(state.date)})`).slice(0, 100);
  const simDateStr = formatSimDate(state.date).slice(0, 32);
  const compactSave = toCompactSavePayload(state);

  let exists = false;
  try {
    const snap = await getDoc(slotRef);
    exists = snap.exists();
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }

  const mutablePayload = {
    slotName: cleanSlotName,
    countryId,
    countryName,
    leaderName,
    simDateStr,
    totalDays: Number.isFinite(state.totalDays) ? state.totalDays : 0,
    treasury: Number.isFinite(state.treasury) ? state.treasury : 0,
    gdpB: Number.isFinite(playerCountry?.gdpB) ? Number(playerCountry?.gdpB) : 0,
    saveData: compactSave,
    updatedAt: serverTimestamp(),
  };

  try {
    if (exists) {
      await updateDoc(slotRef, mutablePayload);
    } else {
      await setDoc(slotRef, {
        ownerUid: user.uid,
        ...mutablePayload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, exists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCloudBackup(uid: string, slotId: string): Promise<void> {
  const safeSlotId = sanitizeId(slotId);
  const path = `users/${uid}/backups/${safeSlotId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'backups', safeSlotId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export interface LocalBackupEnvelope {
  version: number;
  exportedAt: string;
  countryName: string;
  simDateStr: string;
  saveData: GameState;
}

export function exportBackupJson(state: GameState): void {
  const playerCountry = state.countries[state.playerCountryId];
  const simDateStr = formatSimDate(state.date);
  const envelope: LocalBackupEnvelope = {
    version: 5,
    exportedAt: new Date().toISOString(),
    countryName: playerCountry?.nameVi || state.playerCountryId,
    simDateStr,
    saveData: state,
  };
  const blob = new Blob([JSON.stringify(envelope, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = (playerCountry?.iso2 || state.playerCountryId || 'save').toLowerCase();
  a.href = url;
  a.download = `diacau-quyenluc-${slug}-${simDateStr.replace(/\//g, '-')}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseBackupJson(rawText: string): GameState | null {
  try {
    const parsed = JSON.parse(rawText) as Partial<LocalBackupEnvelope> & Partial<GameState>;
    const candidate = parsed.saveData && typeof parsed.saveData === 'object' ? parsed.saveData : parsed;
    if (
      candidate &&
      typeof candidate === 'object' &&
      candidate.countries &&
      Object.keys(candidate.countries).length >= 50 &&
      typeof candidate.playerCountryId === 'string' &&
      typeof candidate.treasury === 'number'
    ) {
      return candidate as GameState;
    }
    return null;
  } catch {
    return null;
  }
}
