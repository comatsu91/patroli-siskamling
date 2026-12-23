import type { PatrolEntry } from '../types/patrol';
import { isValidPatrolEntry, sortPatrolsNewestFirst } from '../utils/patrol';

export const STORAGE_KEY = 'patroli-siskamling:entries:v1';

export class PatrolStorageError extends Error {
  readonly code: 'READ_ERROR' | 'WRITE_ERROR';

  constructor(code: 'READ_ERROR' | 'WRITE_ERROR', message: string) {
    super(message);
    this.name = 'PatrolStorageError';
    this.code = code;
  }
}

/** Builds initial sample patrol entries relative to current time so new entries stay on top. */
export function buildSeedPatrols(): PatrolEntry[] {
  const now = Date.now();
  const hour = 60 * 60 * 1000;

  return sortPatrolsNewestFirst([
    {
      id: 'seed-1',
      patrolAt: new Date(now - 2 * hour).toISOString(),
      officerName: 'Regu Melati (Pak Budi & Mas Andi)',
      area: 'Pos Utama & Blok A',
      status: 'aman',
      notes: 'Gerbang utama terkunci rapi, penerangan jalan menyala normal.',
      createdAt: new Date(now - 2 * hour).toISOString(),
      authorId: 'user-anggota',
      authorRegu: 'Regu Melati',
      verified: false
    },
    {
      id: 'seed-2',
      patrolAt: new Date(now - 6 * hour).toISOString(),
      officerName: 'Pak Hendra',
      area: 'Gang Kenanga / Blok C',
      status: 'perlu_perhatian',
      notes: 'Lampu PJU di pertigaan Blok C padam, perlu dilaporkan ke pengurus RT.',
      createdAt: new Date(now - 6 * hour).toISOString(),
      authorId: 'user-other-1',
      authorRegu: 'Regu Kenanga',
      verified: false
    },
    {
      id: 'seed-3',
      patrolAt: new Date(now - 26 * hour).toISOString(),
      officerName: 'Regu Garuda (Pak Slamet)',
      area: 'Gerbang Selatan',
      status: 'insiden',
      notes: 'Ditemukan pagar samping belum terkunci dan ada orang tidak dikenal melintas; sudah ditegur dan diamankan.',
      createdAt: new Date(now - 26 * hour).toISOString(),
      authorId: 'user-other-2',
      authorRegu: 'Regu Garuda',
      verified: true,
      verifiedBy: 'Bpk. Rahmat',
      verifiedAt: new Date(now - 25 * hour).toISOString(),
      followUpNote: 'Gembok pagar samping sudah diganti dan dilaporkan ke pengurus RW.'
    }
  ]);
}

/** Loads and validates patrol entries from localStorage, seeding sample records on first visit. */
export function loadPatrols(): PatrolEntry[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    throw new PatrolStorageError(
      'READ_ERROR',
      'Tidak dapat mengakses penyimpanan lokal browser.'
    );
  }

  if (raw === null) {
    const seeded = buildSeedPatrols();
    savePatrols(seeded);
    return seeded;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new PatrolStorageError(
      'READ_ERROR',
      'Data jurnal tersimpan rusak atau tidak dapat dibaca.'
    );
  }

  if (!Array.isArray(parsed) || !parsed.every(isValidPatrolEntry)) {
    throw new PatrolStorageError(
      'READ_ERROR',
      'Format data jurnal tersimpan tidak valid.'
    );
  }

  return sortPatrolsNewestFirst(parsed);
}

/** Async wrapper so the UI cleanly exercises loading & error states. */
export async function loadPatrolsAsync(): Promise<PatrolEntry[]> {
  return Promise.resolve().then(() => loadPatrols());
}

/** Persists patrol entries to localStorage and surfaces write errors explicitly. */
export function savePatrols(entries: readonly PatrolEntry[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    throw new PatrolStorageError(
      'WRITE_ERROR',
      'Gagal menyimpan jurnal ke penyimpanan lokal. Pastikan ruang penyimpanan browser tersedia.'
    );
  }
}

/** Prepends a new patrol entry, keeps chronological order, and saves to storage. */
export function addPatrol(
  existing: readonly PatrolEntry[],
  newEntry: PatrolEntry
): PatrolEntry[] {
  const updated = sortPatrolsNewestFirst([newEntry, ...existing]);
  savePatrols(updated);
  return updated;
}

/** Updates an existing patrol entry and saves to storage. */
export function updatePatrol(
  existing: readonly PatrolEntry[],
  entryId: string,
  patch: Partial<PatrolEntry>
): PatrolEntry[] {
  const updated = sortPatrolsNewestFirst(
    existing.map((entry) =>
      entry.id === entryId ? { ...entry, ...patch } : entry
    )
  );
  savePatrols(updated);
  return updated;
}

/** Deletes a single patrol entry by id and saves to storage. */
export function deletePatrol(
  existing: readonly PatrolEntry[],
  entryId: string
): PatrolEntry[] {
  const updated = existing.filter((entry) => entry.id !== entryId);
  savePatrols(updated);
  return updated;
}

/** Clears all stored patrol entries. */
export function clearPatrols(): PatrolEntry[] {
  savePatrols([]);
  return [];
}

/** Restores default sample entries into storage. */
export function resetSeedPatrols(): PatrolEntry[] {
  const seeded = buildSeedPatrols();
  savePatrols(seeded);
  return seeded;
}
