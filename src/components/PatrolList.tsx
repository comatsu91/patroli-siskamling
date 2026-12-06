import type { PatrolEntry, StatusFilterValue } from '../types/patrol';
import { formatPatrolDateTime, STATUS_MAP } from '../utils/patrol';

interface PatrolListProps {
  entries: readonly PatrolEntry[];
  totalEntries: number;
  activeFilter: StatusFilterValue;
  isLoading: boolean;
  loadError: string;
  onRetryLoad: () => void;
  onResetSeed: () => void;
  onResetFilter: () => void;
}

const FILTER_LABELS: Record<StatusFilterValue, string> = {
  semua: 'Semua',
  aman: 'Aman',
  perlu_perhatian: 'Perlu Perhatian',
  insiden: 'Insiden'
};

export function PatrolList({
  entries,
  totalEntries,
  activeFilter,
  isLoading,
  loadError,
  onRetryLoad,
  onResetSeed,
  onResetFilter
}: PatrolListProps) {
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
          <button type="button" className="btn-secondary" onClick={onResetSeed}>
            Pulihkan Data Contoh
          </button>
        </div>
      </div>
    );
  }

  if (totalEntries === 0) {
    return (
      <div className="empty-state" data-testid="empty-state-all">
        <p className="empty-state__title">Belum ada jurnal patroli</p>
        <p className="empty-state__desc">
          Silakan isi Form Jurnal Patroli untuk mencatat laporan ronda pertama.
        </p>
        <button type="button" className="btn-secondary" onClick={onResetSeed}>
          Muat Data Contoh
        </button>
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

  return (
    <ul className="patrol-list" data-testid="patrol-list">
      {entries.map((entry) => {
        const meta = STATUS_MAP[entry.status];
        return (
          <li key={entry.id} className="patrol-item" data-status={entry.status}>
            <div className="patrol-item__top">
              <div className="patrol-item__heading">
                <span className={`status-badge status-badge--${meta.tone}`}>
                  {meta.label}
                </span>
                <h3 className="patrol-item__area">{entry.area}</h3>
              </div>
              <time className="patrol-item__time" dateTime={entry.patrolAt}>
                {formatPatrolDateTime(entry.patrolAt)}
              </time>
            </div>

            <p className="patrol-item__officer">
              Petugas / Regu: <strong>{entry.officerName}</strong>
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
          </li>
        );
      })}
    </ul>
  );
}
