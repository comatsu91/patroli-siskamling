import type { PublicUser } from '../types/auth';
import { ROLE_META } from '../utils/rbac';

interface NavbarProps {
  currentUser: PublicUser | null;
  onOpenLogin: () => void;
  onLogout: () => void;
}

export function Navbar({ currentUser, onOpenLogin, onLogout }: NavbarProps) {
  const roleMeta = currentUser ? ROLE_META[currentUser.role] : null;

  return (
    <nav className="app-navbar" aria-label="Navigasi utama">
      <div className="container app-navbar__inner">
        <div className="app-navbar__brand">
          <span className="app-navbar__dot" aria-hidden="true" />
          <span className="app-navbar__title">Patroli Siskamling</span>
        </div>

        <div className="app-navbar__actions">
          {currentUser && roleMeta ? (
            <>
              <div className="navbar-user" data-testid="navbar-user-info">
                <div className="navbar-user__text">
                  <span className="navbar-user__name" data-testid="navbar-user-name">
                    {currentUser.nama_lengkap}
                  </span>
                  <span className="navbar-user__regu">{currentUser.no_hp}</span>
                </div>
                <span
                  className={`role-badge role-badge--${roleMeta.tone}`}
                  data-testid="navbar-user-role"
                >
                  {currentUser.jabatan_label || roleMeta.label}
                </span>
              </div>
              <button
                type="button"
                className="btn-navbar-logout"
                onClick={onLogout}
                data-testid="navbar-logout-btn"
              >
                Logout
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn-navbar-login"
              onClick={onOpenLogin}
              data-testid="navbar-login-btn"
            >
              Masuk / Daftar
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
