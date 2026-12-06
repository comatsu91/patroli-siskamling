import type {
  ConditionSummaryData,
  PatrolEntry,
  PatrolFormInput,
  PatrolStatus,
  StatusFilterValue,
  ValidationErrors
} from '../types/patrol';

export interface StatusMeta {
  value: PatrolStatus;
  label: string;
  shortHint: string;
  tone: 'safe' | 'warning' | 'danger';
}

export const STATUS_OPTIONS: readonly StatusMeta[] = [
  {
    value: 'aman',
    label: 'Aman',
    shortHint: 'Kondusif, tidak ada temuan mencurigakan',
    tone: 'safe'
  },
  {
    value: 'perlu_perhatian',
    label: 'Perlu Perhatian',
    shortHint: 'Ada hal yang perlu dipantau/ditindaklanjuti',
    tone: 'warning'
  },
  {
    value: 'insiden',
    label: 'Insiden',
    shortHint: 'Gangguan keamanan / butuh penanganan segera',
    tone: 'danger'
  }
];

export const STATUS_MAP: Record<PatrolStatus, StatusMeta> = {
  aman: STATUS_OPTIONS[0],
  perlu_perhatian: STATUS_OPTIONS[1],
  insiden: STATUS_OPTIONS[2]
};

const VALID_STATUSES = new Set<string>(['aman', 'perlu_perhatian', 'insiden']);
const MAX_FUTURE_MS = 24 * 60 * 60 * 1000;

export const FIELD_LIMITS = {
  officerMin: 3,
  officerMax: 80,
  areaMin: 3,
  areaMax: 100,
  notesRequiredMin: 10,
  notesOptionalMin: 5,
  notesMax: 500
} as const;

/** Strips ASCII control characters and normalizes surrounding whitespace. */
export function sanitizePlainText(value: string): string {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

/** Validates untrusted objects loaded from storage before using them in the UI. */
export function isValidPatrolEntry(value: unknown): value is PatrolEntry {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    typeof candidate.patrolAt === 'string' &&
    !Number.isNaN(Date.parse(candidate.patrolAt)) &&
    typeof candidate.officerName === 'string' &&
    candidate.officerName.trim().length > 0 &&
    typeof candidate.area === 'string' &&
    candidate.area.trim().length > 0 &&
    typeof candidate.status === 'string' &&
    VALID_STATUSES.has(candidate.status) &&
    typeof candidate.notes === 'string' &&
    typeof candidate.createdAt === 'string' &&
    !Number.isNaN(Date.parse(candidate.createdAt))
  );
}

/** Validates patrol form fields for emptiness, bounds, valid date, and status-specific notes. */
export function validatePatrolInput(input: PatrolFormInput): ValidationErrors {
  const errors: ValidationErrors = {};
  const officer = sanitizePlainText(input.officerName);
  const area = sanitizePlainText(input.area);
  const notes = sanitizePlainText(input.notes);
  const parsedPatrolMs = Date.parse(input.patrolAt);

  if (!input.patrolAt || Number.isNaN(parsedPatrolMs)) {
    errors.patrolAt = 'Waktu patroli wajib diisi dengan format yang valid.';
  } else if (parsedPatrolMs > Date.now() + MAX_FUTURE_MS) {
    errors.patrolAt = 'Waktu patroli tidak boleh lebih dari 24 jam ke depan.';
  }

  if (!officer) {
    errors.officerName = 'Nama petugas atau regu ronda wajib diisi.';
  } else if (officer.length < FIELD_LIMITS.officerMin) {
    errors.officerName = `Nama petugas minimal ${FIELD_LIMITS.officerMin} karakter.`;
  } else if (officer.length > FIELD_LIMITS.officerMax) {
    errors.officerName = `Nama petugas maksimal ${FIELD_LIMITS.officerMax} karakter.`;
  }

  if (!area) {
    errors.area = 'Area atau pos patroli wajib diisi.';
  } else if (area.length < FIELD_LIMITS.areaMin) {
    errors.area = `Area atau pos patroli minimal ${FIELD_LIMITS.areaMin} karakter.`;
  } else if (area.length > FIELD_LIMITS.areaMax) {
    errors.area = `Area atau pos patroli maksimal ${FIELD_LIMITS.areaMax} karakter.`;
  }

  if (!input.status || !VALID_STATUSES.has(input.status)) {
    errors.status = 'Status kondisi keamanan wajib dipilih.';
  }

  const requiresNotes =
    input.status === 'perlu_perhatian' || input.status === 'insiden';

  if (notes.length > FIELD_LIMITS.notesMax) {
    errors.notes = `Catatan lapangan maksimal ${FIELD_LIMITS.notesMax} karakter.`;
  } else if (requiresNotes) {
    if (!notes) {
      errors.notes =
        'Catatan lapangan wajib diisi untuk status Perlu Perhatian atau Insiden.';
    } else if (notes.length < FIELD_LIMITS.notesRequiredMin) {
      errors.notes = `Catatan lapangan minimal ${FIELD_LIMITS.notesRequiredMin} karakter agar tindak lanjut jelas.`;
    }
  } else if (notes.length > 0 && notes.length < FIELD_LIMITS.notesOptionalMin) {
    errors.notes = `Jika diisi, catatan minimal ${FIELD_LIMITS.notesOptionalMin} karakter.`;
  }

  return errors;
}

/** Sorts patrol entries from newest patrolAt (and createdAt tie-breaker) to oldest. */
export function sortPatrolsNewestFirst(entries: readonly PatrolEntry[]): PatrolEntry[] {
  return [...entries].sort((a, b) => {
    const timeDiff = Date.parse(b.patrolAt) - Date.parse(a.patrolAt);
    if (timeDiff !== 0) {
      return timeDiff;
    }
    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  });
}

/** Filters entries by status and returns them sorted newest-first. */
export function filterAndSortPatrols(
  entries: readonly PatrolEntry[],
  filter: StatusFilterValue
): PatrolEntry[] {
  const filtered =
    filter === 'semua'
      ? entries
      : entries.filter((entry) => entry.status === filter);
  return sortPatrolsNewestFirst(filtered);
}

/** Computes summary metrics across all recorded patrol entries. */
export function calculateConditionSummary(
  entries: readonly PatrolEntry[]
): ConditionSummaryData {
  let aman = 0;
  let perluPerhatian = 0;
  let insiden = 0;

  for (const entry of entries) {
    if (entry.status === 'aman') {
      aman += 1;
    } else if (entry.status === 'perlu_perhatian') {
      perluPerhatian += 1;
    } else if (entry.status === 'insiden') {
      insiden += 1;
    }
  }

  const sorted = sortPatrolsNewestFirst(entries);

  return {
    total: entries.length,
    aman,
    perluPerhatian,
    insiden,
    latestEntry: sorted[0] ?? null
  };
}

/** Formats a Date object as YYYY-MM-DDTHH:mm in local time for datetime-local inputs. */
export function toLocalDateTimeInputValue(date: Date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

/** Formats an ISO or local datetime string into a readable Indonesian timestamp. */
export function formatPatrolDateTime(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(parsed);
}

/** Builds a sanitized PatrolEntry from validated form input. */
export function createPatrolEntry(input: PatrolFormInput): PatrolEntry {
  const nowIso = new Date().toISOString();
  const parsedPatrol = new Date(input.patrolAt);
  const patrolAtIso = Number.isNaN(parsedPatrol.getTime())
    ? nowIso
    : parsedPatrol.toISOString();

  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `patrol-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    id,
    patrolAt: patrolAtIso,
    officerName: sanitizePlainText(input.officerName),
    area: sanitizePlainText(input.area),
    status: input.status as PatrolStatus,
    notes: sanitizePlainText(input.notes),
    createdAt: nowIso
  };
}
