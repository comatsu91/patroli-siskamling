import { useState } from 'react';
import type { PublicUser } from '../types/auth';
import type { PatrolEntry, PatrolStatus, StatusFilterValue } from '../types/patrol';
import {
  formatPatrolDateTime,
  sanitizePlainText,
  STATUS_MAP,
  STATUS_OPTIONS
} from '../utils/patrol';
import {
  canDeletePatrol,
  canEditPatrol,
  canVerifyPatrol
} from '../utils/rbac';

interface PatrolListProps {
  currentUser: PublicUser;
  entries: readonly PatrolEntry[];
  totalEntries: number;
  activeFilter: StatusFilterValue;
  isLoading: boolean;
  loadError: string;
  onRetryLoad: () => void;
  onResetSeed: () => void;
  onResetFilter: () => void;
  onEditEntry: (entry: PatrolEntry) => void;
  onDeleteEntry: (entryId: string) => void;
  onVerifyEntry: (
    entryId: string,
    status: PatrolStatus,
    followUpNote: string
  ) => void;
}

const FILTER_LABELS: Record<StatusFilterValue, string> = {
  semua: 'Semua',
  aman: 'Aman',
  perlu_perhatian: 'Perlu Perhatian',
  insiden: 'Insiden'
};

export function PatrolList({
  currentUser,
  entries,
  totalEntries,
  activeFilter,
  isLoading,
  loadError,
  onRetryLoad,
  onResetSeed,
  onResetFilter,
  onEditEntry,
  onDeleteEntry,
  onVerifyEntry
}: PatrolListProps) {
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [verifyStatus, setVerifyStatus] = useState<PatrolStatus>('aman');
  const [followUpNote, setFollowUpNote] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="loading-state" role="status" data-testid="loading-state">
        <div className="loading-skeleton" />
        <div className="loading-skeleton" />
        <p className="loading-state__text">Memuat data jurnal patroli...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="error-state" role="alert" data-testid="load-error">
        <p className="error-state__title">Gagal memuat jurnal patroli</p>
        <p className="error-state__desc">{loadError}</p>
        <div className="error-state__actions">
          <button type="button" className="btn-secondary" onClick={onRetryLoad}>
            Coba Lagi
          </button>
          {currentUser.role === 'admin' && (
            <button type="button" className="btn-secondary" onClick={onResetSeed}>
              Pulihkan Data Contoh
            </button>
          )}
        </div>
      </div>
    );
  }

  if (totalEntries === 0) {
    return (
      <div className="empty-state" data-testid="empty-state-all">
        <p className="empty-state__title">Belum ada jurnal patroli</p>
        <p className="empty-state__desc">
          {currentUser.role === 'anggota'
            ? 'Belum ada laporan untuk akun atau regu Anda. Silakan isi Form Jurnal Patroli.'
            : 'Silakan isi Form Jurnal Patroli untuk mencatat laporan ronda pertama.'}
        </p>
        {currentUser.role === 'admin' && (
          <button type="button" className="btn-secondary" onClick={onResetSeed}>
            Muat Data Contoh
          </button>
        )}
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="empty-state" data-testid="empty-state-filtered">
        <p className="empty-state__title">
          Tidak ada jurnal dengan status &ldquo;{FILTER_LABELS[activeFilter]}&rdquo;
        </p>
        <p className="empty-state__desc">
          Coba pilih filter lain atau tampilkan semua catatan patroli.
        </p>
        <button type="button" className="btn-secondary" onClick={onResetFilter}>
          Tampilkan Semua Jurnal
        </button>
      </div>
    );
  }

  const handleOpenVerify = (entry: PatrolEntry) => {
    if (!canVerifyPatrol(currentUser, entry)) {
      return;
    }
    setVerifyingId(entry.id);
    setVerifyStatus(entry.status);
    setFollowUpNote(entry.followUpNote ?? '');
    setConfirmDeleteId(null);
  };

  const handleSaveVerify = (entry: PatrolEntry) => {
    if (!canVerifyPatrol(currentUser, entry)) {
      setVerifyingId(null);
      return;
    }
    onVerifyEntry(entry.id, verifyStatus, sanitizePlainText(followUpNote));
    setVerifyingId(null);
    setFollowUpNote('');
  };

  return (
    <ul className="patrol-list" data-testid="patrol-list">
      {entries.map((entry) => {
        const meta = STATUS_MAP[entry.status];
        const allowEdit = canEditPatrol(currentUser, entry);
        const allowDelete = canDeletePatrol(currentUser, entry);
        const allowVerify = canVerifyPatrol(currentUser, entry);

        return (
          <li key={entry.id} className="patrol-item" data-status={entry.status}>
            <div className="patrol-item__top">
              <div className="patrol-item__heading">
                <span className={`status-badge status-badge--${meta.tone}`}>
                  {meta.label}
                </span>
                {entry.verified ? (
                  <span
                    className="verify-badge verify-badge--done"
                    data-testid={`verified-badge-${entry.id}`}
                  >
                    Terverifikasi
                  </span>
                ) : (
                  <span className="verify-badge verify-badge--pending">
                    Belum Diverifikasi
                  </span>
                )}
                <h3 className="patrol-item__area">{entry.area}</h3>
              </div>
              <time className="patrol-item__time" dateTime={entry.patrolAt}>
                {formatPatrolDateTime(entry.patrolAt)}
              </time>
            </div>

            <p className="patrol-item__officer">
              Petugas / Regu: <strong>{entry.officerName}</strong>
              {entry.authorRegu ? ` (${entry.authorRegu})` : ''}
            </p>

            <p className="patrol-item__notes">
              {entry.notes ? (
                entry.notes
              ) : (
                <span className="patrol-item__notes-empty">
                  Tidak ada catatan tambahan.
                </span>
              )}
            </p>

            {entry.verified && (
              <p className="patrol-item__verified-meta">
                Diverifikasi oleh <strong>{entry.verifiedBy ?? 'Pengurus'}</strong>
                {entry.verifiedAt
                  ? ` pada ${formatPatrolDateTime(entry.verifiedAt)}`
                  : ''}
                {entry.followUpNote ? ` — Tindak lanjut: ${entry.followUpNote}` : ''}
              </p>
            )}

            {(allowEdit || allowDelete || allowVerify) && (
              <div className="patrol-item__actions">
                {allowVerify && (
                  <button
                    type="button"
                    className="btn-verify-sm"
                    onClick={() => handleOpenVerify(entry)}
                    data-testid={`verify-btn-${entry.id}`}
                  >
                    {entry.verified ? 'Perbarui Verifikasi' : 'Verifikasi / Tindak Lanjut'}
                  </button>
                )}
                {allowEdit && (
                  <button
                    type="button"
                    className="btn-secondary btn-xs"
                    onClick={() => onEditEntry(entry)}
                    data-testid={`edit-btn-${entry.id}`}
                  >
                    Edit
                  </button>
                )}
                {allowDelete && confirmDeleteId !== entry.id && (
                  <button
                    type="button"
                    className="btn-ghost-danger btn-xs"
                    onClick={() => setConfirmDeleteId(entry.id)}
                    data-testid={`delete-btn-${entry.id}`}
                  >
                    Hapus
                  </button>
                )}
              </div>
            )}

            {confirmDeleteId === entry.id && (
              <div className="inline-confirm-bar">
                <span>Hapus laporan ini?</span>
                <div className="confirm-bar__actions">
                  <button
                    type="button"
                    className="btn-danger-sm btn-xs"
                    onClick={() => {
                      onDeleteEntry(entry.id);
                      setConfirmDeleteId(null);
                    }}
                    data-testid={`confirm-delete-${entry.id}`}
                  >
                    Ya, Hapus
                  </button>
                  <button
                    type="button"
                    className="btn-secondary btn-xs"
                    onClick={() => setConfirmDeleteId(null)}
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}

            {verifyingId === entry.id && allowVerify && (
              <div
                className="verify-panel"
                data-testid={`verify-panel-${entry.id}`}
              >
                <div className="verify-panel__row">
                  <label htmlFor={`verify-status-${entry.id}`} className="form-label">
                    Status Setelah Tindak Lanjut
                  </label>
                  <select
                    id={`verify-status-${entry.id}`}
                    className="form-input"
                    value={verifyStatus}
                    onChange={(e) => setVerifyStatus(e.target.value as PatrolStatus)}
                    disabled={currentUser.role !== 'admin' && entry.status === 'aman'}
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="verify-panel__row">
                  <label htmlFor={`verify-note-${entry.id}`} className="form-label">
                    Catatan Tindak Lanjut (opsional)
                  </label>
                  <input
                    id={`verify-note-${entry.id}`}
                    type="text"
                    maxLength={250}
                    className="form-input"
                    placeholder="Contoh: Lampu jalan sudah diperbaiki tim RT."
                    value={followUpNote}
                    onChange={(e) => setFollowUpNote(e.target.value)}
                  />
                </div>
                <div className="confirm-bar__actions">
                  <button
                    type="button"
                    className="btn-primary btn-xs"
                    onClick={() => handleSaveVerify(entry)}
                    data-testid={`save-verify-${entry.id}`}
                  >
                    Simpan Verifikasi
                  </button>
                  <button
                    type="button"
                    className="btn-secondary btn-xs"
                    onClick={() => setVerifyingId(null)}
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
