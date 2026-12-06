import type { PatrolEntry } from '../types/patrol';
import {
  calculateConditionSummary,
  formatPatrolDateTime,
  isValidPatrolEntry,
  sanitizePlainText,
  sortPatrolsNewestFirst
} from './patrol';

export type BriefingLevel = 'aman' | 'waspada' | 'siaga';

export interface AssistantActionItem {
  id: string;
  priority: 'Tinggi' | 'Sedang' | 'Rutin';
  area: string;
  recommendation: string;
}

export interface PatrolBriefing {
  generatedAt: string;
  overallLevel: BriefingLevel;
  headline: string;
  highlights: string[];
  actionItems: AssistantActionItem[];
  securityNote: string;
}

const MAX_SNIPPET_LENGTH = 120;

function truncateSnippet(text: string): string {
  const clean = sanitizePlainText(text);
  if (clean.length <= MAX_SNIPPET_LENGTH) {
    return clean;
  }
  return `${clean.slice(0, MAX_SNIPPET_LENGTH - 3)}...`;
}

/**
 * Generates a shift briefing and follow-up recommendations locally from validated entries.
 * Uses no frontend API keys/secrets and never mutates stored patrol records.
 */
export function generatePatrolBriefing(
  entries: readonly PatrolEntry[]
): PatrolBriefing {
  const safeEntries = sortPatrolsNewestFirst(entries.filter(isValidPatrolEntry));
  const summary = calculateConditionSummary(safeEntries);
  const generatedAt = new Date().toISOString();

  if (safeEntries.length === 0) {
    return {
      generatedAt,
      overallLevel: 'aman',
      headline: 'Belum ada data patroli untuk diringkas.',
      highlights: [
        'Catat minimal satu laporan ronda melalui Form Jurnal Patroli.'
      ],
      actionItems: [
        {
          id: 'routine-empty',
          priority: 'Rutin',
          area: 'Seluruh Wilayah RT/RW',
          recommendation:
            'Ingatkan petugas ronda malam ini untuk mengisi jurnal patroli saat bertugas.'
        }
      ],
      securityNote:
        'Ringkasan diproses lokal di browser tanpa mengirim data ke pihak ketiga dan tanpa mengubah catatan otomatis.'
    };
  }

  let overallLevel: BriefingLevel = 'aman';
  let headline = `Situasi terpantau kondusif dari ${summary.total} laporan patroli tercatat.`;

  if (summary.insiden > 0) {
    overallLevel = 'siaga';
    headline = `Terdapat ${summary.insiden} laporan insiden dan ${summary.perluPerhatian} perlu perhatian yang memerlukan koordinasi pengurus RT/RW.`;
  } else if (summary.perluPerhatian > 0) {
    overallLevel = 'waspada';
    headline = `Kondisi relatif terkendali dengan ${summary.perluPerhatian} temuan yang perlu perhatian di lapangan.`;
  }

  const latest = summary.latestEntry;
  const highlights = [
    `Total ${summary.total} laporan: ${summary.aman} Aman, ${summary.perluPerhatian} Perlu Perhatian, ${summary.insiden} Insiden.`,
    latest
      ? `Patroli terbaru di ${sanitizePlainText(latest.area)} oleh ${sanitizePlainText(latest.officerName)} (${formatPatrolDateTime(latest.patrolAt)}).`
      : 'Belum ada pembaruan terbaru.'
  ];

  const actionItems: AssistantActionItem[] = [];

  for (const entry of safeEntries) {
    if (entry.status === 'insiden') {
      actionItems.push({
        id: `act-${entry.id}`,
        priority: 'Tinggi',
        area: sanitizePlainText(entry.area),
        recommendation: `Segera koordinasikan verifikasi lapangan dengan koordinator ronda & pengurus RT terkait: "${truncateSnippet(entry.notes)}".`
      });
    } else if (entry.status === 'perlu_perhatian') {
      actionItems.push({
        id: `act-${entry.id}`,
        priority: 'Sedang',
        area: sanitizePlainText(entry.area),
        recommendation: `Jadwalkan pengecekan ulang dan tindak lanjut oleh regu berikutnya: "${truncateSnippet(entry.notes)}".`
      });
    }
  }

  if (actionItems.length === 0) {
    actionItems.push({
      id: 'routine-ok',
      priority: 'Rutin',
      area: 'Seluruh Pos & Blok',
      recommendation:
        'Pertahankan jadwal patroli rutin dan pastikan lampu penerangan serta gerbang tetap terpantau.'
    });
  }

  return {
    generatedAt,
    overallLevel,
    headline,
    highlights,
    actionItems: actionItems.slice(0, 5),
    securityNote:
      'Ringkasan diproses lokal tanpa API key/secret di frontend, input disanitasi, dan tidak ada aksi otomatis yang mengubah data.'
  };
}
