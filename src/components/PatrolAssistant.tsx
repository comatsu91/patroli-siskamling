import { useEffect, useState } from 'react';
import type { PatrolEntry } from '../types/patrol';
import {
  generatePatrolBriefing,
  type BriefingLevel,
  type PatrolBriefing
} from '../utils/assistant';
import { formatPatrolDateTime } from '../utils/patrol';

interface PatrolAssistantProps {
  entries: readonly PatrolEntry[];
  isLoading: boolean;
}

const LEVEL_META: Record<BriefingLevel, { label: string; tone: string }> = {
  aman: { label: 'Kondisi Aman', tone: 'safe' },
  waspada: { label: 'Waspada', tone: 'warning' },
  siaga: { label: 'Perlu Tindakan', tone: 'danger' }
};

export function PatrolAssistant({ entries, isLoading }: PatrolAssistantProps) {
  const [briefing, setBriefing] = useState<PatrolBriefing | null>(null);
  const [assistantError, setAssistantError] = useState<string>('');

  useEffect(() => {
    setBriefing(null);
  }, [entries]);

  const handleGenerate = () => {
    try {
      setAssistantError('');
      setBriefing(generatePatrolBriefing(entries));
    } catch {
      setAssistantError('Gagal menyusun ringkasan laporan ronda.');
    }
  };

  return (
    <section
      className="card assistant-card"
      aria-labelledby="assistant-heading"
      data-testid="patrol-assistant"
    >
      <div className="assistant-card__header">
        <div>
          <h2 id="assistant-heading">Asisten Ringkasan &amp; Saran Tindak Lanjut</h2>
          <p className="card-subtitle">
            Menyusun ringkasan kondisi dan prioritas tindak lanjut secara lokal tanpa mengirim data keluar.
          </p>
        </div>

        <button
          type="button"
          className="btn-secondary"
          disabled={isLoading || entries.length === 0}
          onClick={handleGenerate}
          data-testid="generate-briefing-btn"
        >
          {briefing ? 'Perbarui Ringkasan' : 'Buat Ringkasan & Saran'}
        </button>
      </div>

      {assistantError && (
        <div className="alert alert--error" role="alert">
          {assistantError}
        </div>
      )}

      {!isLoading && entries.length === 0 && (
        <p className="assistant-empty" data-testid="assistant-empty">
          Belum ada jurnal untuk diringkas. Tambahkan laporan patroli terlebih dahulu.
        </p>
      )}

      {briefing && (
        <div className="assistant-output" data-testid="assistant-briefing">
          <div className="assistant-output__top">
            <span
              className={`status-badge status-badge--${
                LEVEL_META[briefing.overallLevel].tone
              }`}
            >
              {LEVEL_META[briefing.overallLevel].label}
            </span>
            <time className="assistant-output__time" dateTime={briefing.generatedAt}>
              Disusun: {formatPatrolDateTime(briefing.generatedAt)}
            </time>
          </div>

          <p className="assistant-headline">{briefing.headline}</p>

          <ul className="assistant-highlights">
            {briefing.highlights.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>

          <h3 className="assistant-subheading">Saran Tindak Lanjut</h3>
          <ul className="assistant-actions">
            {briefing.actionItems.map((item) => (
              <li key={item.id} className="assistant-action-item">
                <span className="assistant-priority">{item.priority}</span>
                <div>
                  <strong>{item.area}:</strong> {item.recommendation}
                </div>
              </li>
            ))}
          </ul>

          <p className="assistant-security-note">{briefing.securityNote}</p>
        </div>
      )}
    </section>
  );
}
