import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccountManager } from './components/AccountManager';
import { ConditionSummary } from './components/ConditionSummary';
import { HeroSection } from './components/HeroSection';
import { LoginModal } from './components/LoginModal';
import { Navbar } from './components/Navbar';
import { PatrolAssistant } from './components/PatrolAssistant';
import { PatrolForm } from './components/PatrolForm';
import { PatrolList } from './components/PatrolList';
import { StatusFilter } from './components/StatusFilter';
import {
  clearSession,
  loadAccounts,
  loadResidents,
  loadSession
} from './services/authStorage';
import {
  addPatrol,
  clearPatrols,
  deletePatrol,
  loadPatrolsAsync,
  resetSeedPatrols,
  updatePatrol
} from './services/patrolStorage';
import type { PublicUser, ResidentRecord, UserAccount } from './types/auth';
import type { PatrolEntry, PatrolStatus, StatusFilterValue } from './types/patrol';
import {
  calculateConditionSummary,
  filterAndSortPatrols
} from './utils/patrol';
import {
  canClearAllPatrols,
  canDeletePatrol,
  canEditPatrol,
  canManageAccounts,
  canVerifyPatrol,
  canViewAssistant,
  filterPatrolsByRole
} from './utils/rbac';

interface AppProps {
  loadEntries?: () => Promise<PatrolEntry[]>;
  initialUser?: PublicUser | null;
}

type AppTab = 'dashboard' | 'accounts';

export function App({
  loadEntries = loadPatrolsAsync,
  initialUser
}: AppProps) {
  const [entries, setEntries] = useState<PatrolEntry[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string>('');
  const [actionError, setActionError] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<StatusFilterValue>('semua');
  const [confirmingClear, setConfirmingClear] = useState<boolean>(false);

  const [currentUser, setCurrentUser] = useState<PublicUser | null>(() =>
    initialUser !== undefined ? initialUser : loadSession()
  );
  const [residents, setResidents] = useState<ResidentRecord[]>(() =>
    loadResidents()
  );
  const [accounts, setAccounts] = useState<UserAccount[]>(() => loadAccounts());
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [isLoginOpen, setIsLoginOpen] = useState<boolean>(false);
  const [loginNotice, setLoginNotice] = useState<string>('');
  const [editingEntry, setEditingEntry] = useState<PatrolEntry | null>(null);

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
  const roleEntries = useMemo(
    () => filterPatrolsByRole(entries, currentUser),
    [entries, currentUser]
  );
  const roleSummary = useMemo(
    () => calculateConditionSummary(roleEntries),
    [roleEntries]
  );
  const visibleEntries = useMemo(
    () => filterAndSortPatrols(roleEntries, activeFilter),
    [roleEntries, activeFilter]
  );

  const handleOpenLogin = (notice = '') => {
    setLoginNotice(notice);
    setIsLoginOpen(true);
  };

  const handleAuthSuccess = (user: PublicUser, nextAccounts: UserAccount[]) => {
    setCurrentUser(user);
    setAccounts(nextAccounts);
    setResidents(loadResidents());
    setIsLoginOpen(false);
    setLoginNotice('');
    setActiveTab('dashboard');
    setActiveFilter('semua');
    setEditingEntry(null);
  };

  const handleLogout = () => {
    clearSession();
    setCurrentUser(null);
    setActiveTab('dashboard');
    setEditingEntry(null);
    setConfirmingClear(false);
  };

  const handleAddPatrol = (newEntry: PatrolEntry) => {
    setActionError('');
    const updated = addPatrol(entries, newEntry);
    setEntries(updated);
  };

  const handleUpdatePatrol = (
    entryId: string,
    patch: Partial<PatrolEntry>
  ) => {
    const target = entries.find((item) => item.id === entryId);
    if (!target || !canEditPatrol(currentUser, target)) {
      setActionError('Anda tidak memiliki izin untuk mengedit laporan ini.');
      return;
    }
    setActionError('');
    const updated = updatePatrol(entries, entryId, patch);
    setEntries(updated);
  };

  const handleDeletePatrol = (entryId: string) => {
    const target = entries.find((item) => item.id === entryId);
    if (!target || !canDeletePatrol(currentUser, target)) {
      setActionError('Anda tidak memiliki izin untuk menghapus laporan ini.');
      return;
    }
    try {
      setActionError('');
      setEntries(deletePatrol(entries, entryId));
      if (editingEntry?.id === entryId) {
        setEditingEntry(null);
      }
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Gagal menghapus laporan.'
      );
    }
  };

  const handleVerifyPatrol = (
    entryId: string,
    status: PatrolStatus,
    followUpNote: string
  ) => {
    if (!currentUser) return;
    const target = entries.find((item) => item.id === entryId);
    if (!target || !canVerifyPatrol(currentUser, target)) {
      setActionError(
        'Hanya Admin atau Ketua RT / Pengurus yang dapat memverifikasi laporan ini.'
      );
      return;
    }
    try {
      setActionError('');
      const updated = updatePatrol(entries, entryId, {
        status,
        verified: true,
        verifiedBy: currentUser.nama_lengkap,
        verifiedAt: new Date().toISOString(),
        followUpNote
      });
      setEntries(updated);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Gagal memverifikasi laporan.'
      );
    }
  };

  const handleConfirmClear = () => {
    try {
      setActionError('');
      setEntries(clearPatrols());
      setActiveFilter('semua');
      setConfirmingClear(false);
      setEditingEntry(null);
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
      setEditingEntry(null);
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Gagal memulihkan data contoh.';
      setActionError(message);
    }
  };

  const handleQuickCreatePatrol = () => {
    if (!currentUser) {
      handleOpenLogin('Silakan masuk atau daftar terlebih dahulu untuk mencatat patroli.');
      return;
    }
    setActiveTab('dashboard');
    window.setTimeout(() => {
      if (typeof formSectionRef.current?.scrollIntoView === 'function') {
        formSectionRef.current.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
      }
      firstInputRef.current?.focus({ preventScroll: true });
    }, 0);
  };

  const handleQuickViewJournal = () => {
    if (!currentUser) {
      handleOpenLogin('Silakan masuk atau daftar terlebih dahulu untuk melihat daftar jurnal.');
      return;
    }
    setActiveTab('dashboard');
    window.setTimeout(() => {
      if (typeof journalSectionRef.current?.scrollIntoView === 'function') {
        journalSectionRef.current.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
      }
    }, 0);
  };

  const handleEditEntry = (entry: PatrolEntry) => {
    if (!canEditPatrol(currentUser, entry)) {
      setActionError('Anda tidak memiliki izin untuk mengedit laporan ini.');
      return;
    }
    setEditingEntry(entry);
    if (typeof formSectionRef.current?.scrollIntoView === 'function') {
      formSectionRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }
    firstInputRef.current?.focus({ preventScroll: true });
  };

  const showAssistant = canViewAssistant(currentUser);
  const showAccountManager = canManageAccounts(currentUser);
  const showClearAll = canClearAllPatrols(currentUser);

  return (
    <div className="app-shell">
      <Navbar
        currentUser={currentUser}
        onOpenLogin={() => handleOpenLogin()}
        onLogout={handleLogout}
      />

      <HeroSection
        summary={summary}
        isLoading={isLoading}
        onQuickCreatePatrol={handleQuickCreatePatrol}
        onQuickViewJournal={handleQuickViewJournal}
      />

      <main className="container main-content">
        <ConditionSummary summary={summary} />

        {!currentUser ? (
          <section
            className="card auth-gate-card"
            data-testid="auth-gate"
            aria-labelledby="auth-gate-heading"
          >
            <div className="auth-gate-card__content">
              <span className="hero-eyebrow">Akses Tanpa OTP &bull; Data Penduduk</span>
              <h2 id="auth-gate-heading">
                Aktivasi atau Login dengan Nama &amp; No. HP
              </h2>
              <p className="auth-gate-card__desc">
                Anda dapat memantau ringkasan kondisi keamanan di atas tanpa login.
                Untuk mengisi <strong>Form Jurnal Patroli</strong> atau melihat{' '}
                <strong>Daftar Jurnal</strong>, silakan masuk atau aktivasi akun
                menggunakan Nama dan No. HP yang terdaftar di data penduduk.
              </p>
              <button
                type="button"
                className="btn-hero-primary"
                onClick={() => handleOpenLogin()}
                data-testid="auth-gate-login-btn"
              >
                Masuk / Daftar Sekarang
              </button>
            </div>
          </section>
        ) : (
          <>
            {showAccountManager && (
              <div
                className="app-tabs"
                role="tablist"
                aria-label="Navigasi panel kerja"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'dashboard'}
                  className={`app-tab ${activeTab === 'dashboard' ? 'app-tab--active' : ''}`}
                  onClick={() => setActiveTab('dashboard')}
                  data-testid="tab-dashboard"
                >
                  Jurnal &amp; Dashboard
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'accounts'}
                  className={`app-tab ${activeTab === 'accounts' ? 'app-tab--active' : ''}`}
                  onClick={() => setActiveTab('accounts')}
                  data-testid="tab-accounts"
                >
                  Kelola Akun &amp; Import Excel
                </button>
              </div>
            )}

            {activeTab === 'accounts' && showAccountManager ? (
              <AccountManager
                currentUser={currentUser}
                residents={residents}
                accounts={accounts}
                onDataChange={(nextResidents, nextAccounts) => {
                  setResidents(nextResidents);
                  setAccounts(nextAccounts);
                  const refreshed = nextAccounts.find(
                    (a) => a.id === currentUser.id
                  );
                  if (refreshed) {
                    setCurrentUser(refreshed);
                  }
                }}
              />
            ) : (
              <div className="workspace-grid">
                <div
                  ref={formSectionRef}
                  id="patrol-form-section"
                  className="workspace-form"
                >
                  <PatrolForm
                    currentUser={currentUser}
                    editingEntry={editingEntry}
                    onAddPatrol={handleAddPatrol}
                    onUpdatePatrol={handleUpdatePatrol}
                    onCancelEdit={() => setEditingEntry(null)}
                    firstInputRef={firstInputRef}
                  />
                </div>

                <div className="workspace-right">
                  {showAssistant && (
                    <PatrolAssistant entries={entries} isLoading={isLoading} />
                  )}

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
                          {currentUser.role === 'anggota'
                            ? `Menampilkan ${visibleEntries.length} dari ${roleEntries.length} catatan milik Anda.`
                            : `Menampilkan ${visibleEntries.length} dari ${roleEntries.length} catatan (terbaru di atas).`}
                        </p>
                      </div>

                      {showClearAll &&
                        !isLoading &&
                        entries.length > 0 &&
                        !confirmingClear && (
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
                      summary={roleSummary}
                      onChangeFilter={setActiveFilter}
                    />

                    <PatrolList
                      currentUser={currentUser}
                      entries={visibleEntries}
                      totalEntries={roleEntries.length}
                      activeFilter={activeFilter}
                      isLoading={isLoading}
                      loadError={loadError}
                      onRetryLoad={() => void fetchEntries()}
                      onResetSeed={handleResetSeed}
                      onResetFilter={() => setActiveFilter('semua')}
                      onEditEntry={handleEditEntry}
                      onDeleteEntry={handleDeletePatrol}
                      onVerifyEntry={handleVerifyPatrol}
                    />
                  </section>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <LoginModal
        isOpen={isLoginOpen}
        notice={loginNotice}
        onClose={() => {
          setIsLoginOpen(false);
          setLoginNotice('');
        }}
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );
}

export default App;
