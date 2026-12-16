import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ConditionSummary } from './components/ConditionSummary';
import { HeroSection } from './components/HeroSection';
import { PatrolAssistant } from './components/PatrolAssistant';
import { PatrolForm } from './components/PatrolForm';
import { PatrolList } from './components/PatrolList';
import { StatusFilter } from './components/StatusFilter';
import {
  addPatrol,
  clearPatrols,
  loadPatrolsAsync,
  resetSeedPatrols
} from './services/patrolStorage';
import type { PatrolEntry, StatusFilterValue } from './types/patrol';
import {
  calculateConditionSummary,
  filterAndSortPatrols
} from './utils/patrol';

interface AppProps {
  loadEntries?: () => Promise<PatrolEntry[]>;
}

export function App({ loadEntries = loadPatrolsAsync }: AppProps) {
  const [entries, setEntries] = useState<PatrolEntry[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string>('');
  const [actionError, setActionError] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<StatusFilterValue>('semua');
  const [confirmingClear, setConfirmingClear] = useState<boolean>(false);

  const formSectionRef = useRef<HTMLDivElement>(null);
  const journalSectionRef = useRef<HTMLElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);

  const fetchEntries = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    setActionError('');
    try {
      const loaded = await loadEntries();
      setEntries(loaded);
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Terjadi kesalahan saat membaca data jurnal.';
      setLoadError(message);
    } finally {
      setIsLoading(false);
    }
  }, [loadEntries]);

  useEffect(() => {
    void fetchEntries();
  }, [fetchEntries]);

  const summary = useMemo(() => calculateConditionSummary(entries), [entries]);
  const visibleEntries = useMemo(
    () => filterAndSortPatrols(entries, activeFilter),
    [entries, activeFilter]
  );

  const handleAddPatrol = (newEntry: PatrolEntry) => {
    setActionError('');
    const updated = addPatrol(entries, newEntry);
    setEntries(updated);
  };

  const handleConfirmClear = () => {
    try {
      setActionError('');
      setEntries(clearPatrols());
      setActiveFilter('semua');
      setConfirmingClear(false);
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Gagal mengosongkan daftar jurnal.';
      setActionError(message);
      setConfirmingClear(false);
    }
  };

  const handleResetSeed = () => {
    try {
      setActionError('');
      setLoadError('');
      setEntries(resetSeedPatrols());
      setActiveFilter('semua');
      setConfirmingClear(false);
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Gagal memulihkan data contoh.';
      setActionError(message);
    }
  };

  const handleQuickCreatePatrol = () => {
    if (typeof formSectionRef.current?.scrollIntoView === 'function') {
      formSectionRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }
    firstInputRef.current?.focus({ preventScroll: true });
  };

  const handleQuickViewJournal = () => {
    if (typeof journalSectionRef.current?.scrollIntoView === 'function') {
      journalSectionRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }
  };

  return (
    <div className="app-shell">
      <HeroSection
        summary={summary}
        isLoading={isLoading}
        onQuickCreatePatrol={handleQuickCreatePatrol}
        onQuickViewJournal={handleQuickViewJournal}
      />

      <main className="container main-content">
        <ConditionSummary summary={summary} />

        <div className="workspace-grid">
          <div
            ref={formSectionRef}
            id="patrol-form-section"
            className="workspace-form"
          >
            <PatrolForm
              onAddPatrol={handleAddPatrol}
              firstInputRef={firstInputRef}
            />
          </div>

          <div className="workspace-right">
            <PatrolAssistant entries={entries} isLoading={isLoading} />

            <section
              ref={journalSectionRef}
              id="journal-list-section"
              className="card journal-card"
              aria-labelledby="journal-heading"
            >
              <div className="journal-card__header">
                <div>
                  <h2 id="journal-heading">Daftar Jurnal Patroli</h2>
                  <p className="card-subtitle">
                    Menampilkan {visibleEntries.length} dari {entries.length}{' '}
                    catatan (terbaru di atas).
                  </p>
                </div>

                {!isLoading && entries.length > 0 && !confirmingClear && (
                  <button
                    type="button"
                    className="btn-ghost-danger"
                    onClick={() => setConfirmingClear(true)}
                    data-testid="request-clear-btn"
                  >
                    Kosongkan Daftar
                  </button>
                )}
              </div>

              {confirmingClear && (
                <div
                  className="confirm-bar"
                  role="alertdialog"
                  aria-label="Konfirmasi hapus semua jurnal"
                  data-testid="confirm-clear-dialog"
                >
                  <span>
                    Tindakan ini akan menghapus seluruh jurnal tersimpan di
                    browser. Lanjutkan?
                  </span>
                  <div className="confirm-bar__actions">
                    <button
                      type="button"
                      className="btn-danger-sm"
                      onClick={handleConfirmClear}
                      data-testid="confirm-clear-yes"
                    >
                      Ya, Hapus Semua
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setConfirmingClear(false)}
                      data-testid="confirm-clear-cancel"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              )}

              {actionError && (
                <div
                  className="alert alert--error"
                  role="alert"
                  data-testid="action-error"
                >
                  {actionError}
                </div>
              )}

              <StatusFilter
                activeFilter={activeFilter}
                summary={summary}
                onChangeFilter={setActiveFilter}
              />

              <PatrolList
                entries={visibleEntries}
                totalEntries={entries.length}
                activeFilter={activeFilter}
                isLoading={isLoading}
                loadError={loadError}
                onRetryLoad={() => void fetchEntries()}
                onResetSeed={handleResetSeed}
                onResetFilter={() => setActiveFilter('semua')}
              />
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
