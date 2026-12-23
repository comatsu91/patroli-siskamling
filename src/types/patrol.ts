export type PatrolStatus = 'aman' | 'perlu_perhatian' | 'insiden';

export type StatusFilterValue = 'semua' | PatrolStatus;

export interface PatrolEntry {
  id: string;
  patrolAt: string;
  officerName: string;
  area: string;
  status: PatrolStatus;
  notes: string;
  createdAt: string;
  authorId?: string;
  authorRegu?: string;
  verified?: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
  followUpNote?: string;
}

export interface PatrolFormInput {
  patrolAt: string;
  officerName: string;
  area: string;
  status: PatrolStatus | '';
  notes: string;
}

export type ValidationErrors = Partial<
  Record<'patrolAt' | 'officerName' | 'area' | 'status' | 'notes', string>
>;

export interface ConditionSummaryData {
  total: number;
  aman: number;
  perluPerhatian: number;
  insiden: number;
  latestEntry: PatrolEntry | null;
}
