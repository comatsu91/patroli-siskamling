import { useRef, type CSSProperties, type PointerEvent } from 'react';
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

export interface HeroVisualAnchor {
  beamOriginX: number;
  beamOriginY: number;
  headCenterX: number;
  headCenterY: number;
  headRadiusX: number;
  headRadiusY: number;
  neckOriginX: number;
  neckOriginY: number;
}

export interface HeroVisualConfig {
  src: string;
  alt: string;
  toneClass: 'safe' | 'warning' | 'danger' | 'neutral';
  anchor: HeroVisualAnchor;
}

export interface PointerEffectValues {
  pointerX: string;
  pointerY: string;
  beamAngle: string;
  beamOpacity: string;
  headRotate: string;
  headShiftX: string;
  headShiftY: string;
}

const DEFAULT_ANCHOR: HeroVisualAnchor = {
  beamOriginX: 52.6,
  beamOriginY: 58.2,
  headCenterX: 55.2,
  headCenterY: 52.2,
  headRadiusX: 3.2,
  headRadiusY: 4.5,
  neckOriginX: 55.2,
  neckOriginY: 55.2
};

export const HERO_DEFAULT_VISUAL: HeroVisualConfig = {
  src: heroPatrolAman3d,
  alt: 'Ilustrasi 3D pos ronda dan patroli keamanan lingkungan siskamling pada malam hari',
  toneClass: 'neutral',
  anchor: DEFAULT_ANCHOR
};

export const HERO_VISUAL_MAP: Record<PatrolStatus, HeroVisualConfig> = {
  aman: {
    src: heroPatrolAman3d,
    alt: 'Ilustrasi 3D pos ronda dan patroli keamanan lingkungan siskamling dalam kondisi aman pada malam hari',
    toneClass: 'safe',
    anchor: DEFAULT_ANCHOR
  },
  perlu_perhatian: {
    src: heroPatrolPantauan3d,
    alt: 'Ilustrasi 3D patroli lingkungan siskamling dalam status pantauan atau perlu perhatian pada malam hari',
    toneClass: 'warning',
    anchor: {
      beamOriginX: 63.2,
      beamOriginY: 52.8,
      headCenterX: 66.8,
      headCenterY: 51.0,
      headRadiusX: 3.0,
      headRadiusY: 4.3,
      neckOriginX: 66.8,
      neckOriginY: 53.8
    }
  },
  insiden: {
    src: heroPatrolInsiden3d,
    alt: 'Ilustrasi 3D respons cepat patroli lingkungan siskamling pada kondisi insiden prioritas tinggi di malam hari',
    toneClass: 'danger',
    anchor: {
      beamOriginX: 46.5,
      beamOriginY: 63.5,
      headCenterX: 44.5,
      headCenterY: 56.5,
      headRadiusX: 3.2,
      headRadiusY: 4.6,
      neckOriginX: 44.5,
      neckOriginY: 59.5
    }
  }
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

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

/** Computes clamped flashlight spotlight, beam angle, and subtle head-tracking transforms. */
export function computePointerEffects(
  relX: number,
  relY: number,
  anchor: HeroVisualAnchor
): PointerEffectValues {
  const cx = clamp(relX, 0, 1);
  const cy = clamp(relY, 0, 1);

  const dx = cx - anchor.beamOriginX / 100;
  const dy = cy - anchor.beamOriginY / 100;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

  const hx = cx - anchor.headCenterX / 100;
  const hy = cy - anchor.headCenterY / 100;
  const headRotateDeg = clamp(hx * 8 + hy * 2, -5, 5);
  const headShiftX = clamp(hx * 4, -2.5, 2.5);
  const headShiftY = clamp(hy * 2.5, -1.5, 1.5);

  return {
    pointerX: `${(cx * 100).toFixed(2)}%`,
    pointerY: `${(cy * 100).toFixed(2)}%`,
    beamAngle: `${angleDeg.toFixed(2)}deg`,
    beamOpacity: '1',
    headRotate: `${headRotateDeg.toFixed(2)}deg`,
    headShiftX: `${headShiftX.toFixed(2)}px`,
    headShiftY: `${headShiftY.toFixed(2)}px`
  };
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
  const canvasRef = useRef<HTMLDivElement>(null);

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (
      event.pointerType === 'touch' ||
      !Number.isFinite(event.clientX) ||
      !Number.isFinite(event.clientY)
    ) {
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    const relX = (event.clientX - rect.left) / rect.width;
    const relY = (event.clientY - rect.top) / rect.height;
    const effects = computePointerEffects(relX, relY, visual.anchor);

    canvas.style.setProperty('--pointer-x', effects.pointerX);
    canvas.style.setProperty('--pointer-y', effects.pointerY);
    canvas.style.setProperty('--beam-angle', effects.beamAngle);
    canvas.style.setProperty('--beam-opacity', effects.beamOpacity);
    canvas.style.setProperty('--head-rotate', effects.headRotate);
    canvas.style.setProperty('--head-shift-x', effects.headShiftX);
    canvas.style.setProperty('--head-shift-y', effects.headShiftY);
  };

  const handlePointerLeave = () => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    canvas.style.setProperty('--beam-opacity', '0');
    canvas.style.setProperty('--head-rotate', '0deg');
    canvas.style.setProperty('--head-shift-x', '0px');
    canvas.style.setProperty('--head-shift-y', '0px');
  };

  const canvasVars = {
    '--beam-origin-x': `${visual.anchor.beamOriginX}%`,
    '--beam-origin-y': `${visual.anchor.beamOriginY}%`,
    '--head-cx': `${visual.anchor.headCenterX}%`,
    '--head-cy': `${visual.anchor.headCenterY}%`,
    '--head-rx': `${visual.anchor.headRadiusX}%`,
    '--head-ry': `${visual.anchor.headRadiusY}%`,
    '--neck-ox': `${visual.anchor.neckOriginX}%`,
    '--neck-oy': `${visual.anchor.neckOriginY}%`,
    '--pointer-x': `${visual.anchor.beamOriginX}%`,
    '--pointer-y': `${visual.anchor.beamOriginY}%`,
    '--beam-angle': '0deg',
    '--beam-opacity': '0',
    '--head-rotate': '0deg',
    '--head-shift-x': '0px',
    '--head-shift-y': '0px'
  } as CSSProperties;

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
            <div
              ref={canvasRef}
              className="hero-3d-canvas"
              data-testid="hero-3d-canvas"
              style={canvasVars}
              onPointerMove={handlePointerMove}
              onPointerLeave={handlePointerLeave}
            >
              <div
                className={`hero-3d-scene hero-3d-scene--${visual.toneClass}`}
                data-testid="hero-3d-scene"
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

                <img
                  src={visual.src}
                  alt=""
                  aria-hidden="true"
                  width={720}
                  height={540}
                  decoding="async"
                  className="hero-officer-head"
                  data-testid="hero-officer-head"
                />
              </div>

              {visual.toneClass === 'safe' && (
                <div
                  className="hero-safe-ambient"
                  aria-hidden="true"
                  data-testid="hero-safe-ambient"
                />
              )}

              <div
                className="hero-flashlight-beam"
                aria-hidden="true"
                data-testid="hero-flashlight-beam"
              />
              <div
                className="hero-flashlight-glow"
                aria-hidden="true"
                data-testid="hero-flashlight-glow"
              />
            </div>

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
