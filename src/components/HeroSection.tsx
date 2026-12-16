import heroPatrolAman3d from '../assets/hero-patrol-3d.png';
import heroPatrolInsiden3d from '../assets/hero-patrol-insiden-3d.png';
import heroPatrolPantauan3d from '../assets/hero-patrol-pantauan-3d.png';
import type { ConditionSummaryData, PatrolStatus } from '../types/patrol';
import { formatPatrolDateTime, STATUS_MAP } from '../utils/patrol';

interface HeroSectionProps {
  summary: ConditionSummaryData;
  isLoading: boolean;
  onQuickCreatePatrol: () => void;
  onQuickViewJournal: () => void;
}

export interface HeroVisualConfig {
  src: string;
  alt: string;
  toneClass: 'safe' | 'warning' | 'danger' | 'neutral';
}

export const HERO_DEFAULT_VISUAL: HeroVisualConfig = {
  src: heroPatrolAman3d,
  alt: 'Ilustrasi 3D pos ronda dan patroli keamanan lingkungan siskamling pada malam hari',
  toneClass: 'neutral'
};

export const HERO_VISUAL_MAP: Record<PatrolStatus, HeroVisualConfig> = {
  aman: {
    src: heroPatrolAman3d,
    alt: 'Ilustrasi 3D pos ronda dan patroli keamanan lingkungan siskamling dalam kondisi aman pada malam hari',
    toneClass: 'safe'
  },
  perlu_perhatian: {
    src: heroPatrolPantauan3d,
    alt: 'Ilustrasi 3D patroli lingkungan siskamling dalam status pantauan atau perlu perhatian pada malam hari',
    toneClass: 'warning'
  },
  insiden: {
    src: heroPatrolInsiden3d,
    alt: 'Ilustrasi 3D respons cepat patroli lingkungan siskamling pada kondisi insiden prioritas tinggi di malam hari',
    toneClass: 'danger'
  }
};

/** Resolves hero 3D visual & frame tone from latest patrol status with a safe default fallback. */
export function resolveHeroVisual(
  status: PatrolStatus | string | null | undefined,
  isLoading: boolean
): HeroVisualConfig {
  if (
    isLoading ||
    !status ||
    !Object.prototype.hasOwnProperty.call(HERO_VISUAL_MAP, status)
  ) {
    return HERO_DEFAULT_VISUAL;
  }
  return HERO_VISUAL_MAP[status as PatrolStatus];
}

export function HeroSection({
  summary,
  isLoading,
  onQuickCreatePatrol,
  onQuickViewJournal
}: HeroSectionProps) {
  const latest = summary.latestEntry;
  const latestMeta = latest ? STATUS_MAP[latest.status] : null;
  const visual = resolveHeroVisual(latest?.status, isLoading);

  return (
    <header className="hero-section" data-testid="hero-section">
      <div className="container hero-grid">
        <div className="hero-content">
          <span className="hero-eyebrow">
            Keamanan Swakarsa &bull; Sistem Patroli RT/RW
          </span>
          <h1 className="hero-title">Patroli Siskamling</h1>
          <p className="hero-subtitle">
            Catat laporan ronda malam warga secara terstruktur, pantau kondisi
            keamanan tiap blok dalam satu dasbor, dan bantu pengurus RT/RW
            menindaklanjuti temuan lapangan dengan cepat.
          </p>

          <div className="hero-actions">
            <button
              type="button"
              className="btn-hero-primary"
              onClick={onQuickCreatePatrol}
              data-testid="hero-cta-form"
            >
              Catat Patroli Sekarang
            </button>
            <button
              type="button"
              className="btn-hero-secondary"
              onClick={onQuickViewJournal}
              data-testid="hero-cta-journal"
            >
              Lihat Daftar Jurnal
            </button>
          </div>

          <div className="hero-meta-row">
            <span className="hero-meta-item">
              <strong>{summary.total}</strong> laporan tercatat
            </span>
            <span className="hero-meta-dot" aria-hidden="true">
              &bull;
            </span>
            <span className="hero-meta-item">
              <strong>{summary.aman}</strong> aman &bull;{' '}
              <strong>{summary.perluPerhatian + summary.insiden}</strong> butuh
              atensi
            </span>
          </div>
        </div>

        <div className="hero-visual-stage">
          <div
            className={`hero-3d-frame hero-3d-frame--${visual.toneClass}`}
            data-testid="hero-3d-frame"
            data-visual-tone={visual.toneClass}
          >
            <img
              src={visual.src}
              alt={visual.alt}
              width={720}
              height={540}
              loading="eager"
              decoding="async"
              className="hero-3d-image"
              data-testid="hero-3d-image"
            />

            <div
              className="hero-status-chip"
              data-testid="hero-latest-status"
              aria-live="polite"
            >
              <div className="hero-status-chip__row">
                <span className="hero-status-chip__label">Kondisi Terkini</span>
                {isLoading ? (
                  <span className="status-badge status-badge--neutral">
                    Memuat...
                  </span>
                ) : latest && latestMeta ? (
                  <span className={`status-badge status-badge--${latestMeta.tone}`}>
                    {latestMeta.label}
                  </span>
                ) : (
                  <span className="status-badge status-badge--neutral">
                    Belum ada laporan
                  </span>
                )}
              </div>

              {!isLoading && latest && (
                <p className="hero-status-chip__detail">
                  {latest.area} &bull; {formatPatrolDateTime(latest.patrolAt)}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
