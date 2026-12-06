import type { ConditionSummaryData } from '../types/patrol';
import { formatPatrolDateTime, STATUS_MAP } from '../utils/patrol';

interface ConditionSummaryProps {
  summary: ConditionSummaryData;
}

export function ConditionSummary({ summary }: ConditionSummaryProps) {
  const latest = summary.latestEntry;
  const latestMeta = latest ? STATUS_MAP[latest.status] : null;

  return (
    <section className="summary-section" aria-label="Ringkasan Kondisi Keamanan">
      <div className="summary-grid">
        <article className="stat-card stat-card--neutral">
          <span className="stat-label">Total Patroli</span>
          <strong className="stat-value" data-testid="summary-total">
            {summary.total}
          </strong>
          <span className="stat-caption">Seluruh laporan tercatat</span>
        </article>

        <article className="stat-card stat-card--safe">
          <span className="stat-label">Aman</span>
          <strong className="stat-value" data-testid="summary-aman">
            {summary.aman}
          </strong>
          <span className="stat-caption">Situasi kondusif</span>
        </article>

        <article className="stat-card stat-card--warning">
          <span className="stat-label">Perlu Perhatian</span>
          <strong className="stat-value" data-testid="summary-perlu-perhatian">
            {summary.perluPerhatian}
          </strong>
          <span className="stat-caption">Perlu pantauan / tindak lanjut</span>
        </article>

        <article className="stat-card stat-card--danger">
          <span className="stat-label">Insiden</span>
          <strong className="stat-value" data-testid="summary-insiden">
            {summary.insiden}
          </strong>
          <span className="stat-caption">Gangguan / kejadian darurat</span>
        </article>
      </div>

      <div className="latest-banner" data-testid="latest-condition-banner">
        {latest && latestMeta ? (
          <>
            <div className="latest-banner__left">
              <span className="latest-banner__title">Kondisi Terkini:</span>
              <span className={`status-badge status-badge--${latestMeta.tone}`}>
                {latestMeta.label}
              </span>
              <span className="latest-banner__detail">
                {latest.area} — oleh {latest.officerName}
              </span>
            </div>
            <time className="latest-banner__time" dateTime={latest.patrolAt}>
              Pembaruan: {formatPatrolDateTime(latest.patrolAt)}
            </time>
          </>
        ) : (
          <span className="latest-banner__detail">
            Belum ada laporan patroli yang tercatat.
          </span>
        )}
      </div>
    </section>
  );
}
