import { describe, expect, it } from 'vitest';
import type { PatrolEntry, PatrolFormInput } from '../types/patrol';
import { generatePatrolBriefing } from './assistant';
import {
  calculateConditionSummary,
  createPatrolEntry,
  filterAndSortPatrols,
  isValidPatrolEntry,
  sanitizePlainText,
  toLocalDateTimeInputValue,
  validatePatrolInput
} from './patrol';

describe('validatePatrolInput & sanitization', () => {
  const validInput: PatrolFormInput = {
    patrolAt: toLocalDateTimeInputValue(),
    officerName: 'Regu Melati',
    area: 'Pos Utama Blok A',
    status: 'aman',
    notes: ''
  };

  it('menerima input valid untuk status aman tanpa catatan', () => {
    expect(validatePatrolInput(validInput)).toEqual({});
  });

  it('menolak field wajib yang kosong', () => {
    const errors = validatePatrolInput({
      patrolAt: '',
      officerName: '   ',
      area: '',
      status: '',
      notes: ''
    });

    expect(errors.patrolAt).toBeDefined();
    expect(errors.officerName).toBeDefined();
    expect(errors.area).toBeDefined();
    expect(errors.status).toBeDefined();
  });

  it('menolak input yang panjangnya kurang dari batas minimal', () => {
    const errors = validatePatrolInput({
      patrolAt: toLocalDateTimeInputValue(),
      officerName: 'AB',
      area: 'P1',
      status: 'perlu_perhatian',
      notes: 'Pendek'
    });

    expect(errors.officerName).toContain('minimal 3 karakter');
    expect(errors.area).toContain('minimal 3 karakter');
    expect(errors.notes).toContain('minimal 10 karakter');
  });

  it('menolak input yang melebihi batas maksimal atau tanggal jauh di masa depan', () => {
    const farFuture = new Date(Date.now() + 48 * 60 * 60 * 1000);
    const errors = validatePatrolInput({
      patrolAt: toLocalDateTimeInputValue(farFuture),
      officerName: 'A'.repeat(81),
      area: 'B'.repeat(101),
      status: 'aman',
      notes: 'C'.repeat(501)
    });

    expect(errors.patrolAt).toContain('24 jam');
    expect(errors.officerName).toContain('maksimal 80');
    expect(errors.area).toContain('maksimal 100');
    expect(errors.notes).toContain('maksimal 500');
  });

  it('mewajibkan catatan minimal 10 karakter saat status insiden atau perlu perhatian', () => {
    const errors = validatePatrolInput({
      ...validInput,
      status: 'insiden',
      notes: ''
    });

    expect(errors.notes).toContain('wajib diisi');
  });

  it('menghapus karakter kontrol pada teks tidak tepercaya', () => {
    expect(sanitizePlainText('  Pak\u0000 Budi\u0007  ')).toBe('Pak Budi');
  });
});

describe('filterAndSortPatrols, calculateConditionSummary, & assistant', () => {
  const entries: PatrolEntry[] = [
    {
      id: '1',
      patrolAt: '2026-12-06T20:00:00.000Z',
      officerName: 'Pak Budi',
      area: 'Pos 1',
      status: 'aman',
      notes: 'Situasi kondusif.',
      createdAt: '2026-12-06T20:00:00.000Z'
    },
    {
      id: '2',
      patrolAt: '2026-12-06T23:00:00.000Z',
      officerName: 'Pak Andi',
      area: 'Blok C',
      status: 'insiden',
      notes: 'Pagar gerbang rusak dan perlu perbaikan.',
      createdAt: '2026-12-06T23:00:00.000Z'
    },
    {
      id: '3',
      patrolAt: '2026-12-06T21:30:00.000Z',
      officerName: 'Regu Garuda',
      area: 'Gang 2',
      status: 'perlu_perhatian',
      notes: 'Lampu jalan mati di tikungan.',
      createdAt: '2026-12-06T21:30:00.000Z'
    }
  ];

  it('mengurutkan jurnal dari waktu patroli terbaru ke terlama', () => {
    const sorted = filterAndSortPatrols(entries, 'semua');
    expect(sorted.map((item) => item.id)).toEqual(['2', '3', '1']);
  });

  it('memfilter jurnal secara akurat berdasarkan status', () => {
    const filtered = filterAndSortPatrols(entries, 'perlu_perhatian');
    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe('3');
  });

  it('menghitung ringkasan kondisi total, per status, dan entri terbaru', () => {
    const summary = calculateConditionSummary(entries);
    expect(summary.total).toBe(3);
    expect(summary.aman).toBe(1);
    expect(summary.perluPerhatian).toBe(1);
    expect(summary.insiden).toBe(1);
    expect(summary.latestEntry?.id).toBe('2');
  });

  it('membuat PatrolEntry tertrim dari input form', () => {
    const entry = createPatrolEntry({
      patrolAt: toLocalDateTimeInputValue(),
      officerName: '  Pak Slamet  ',
      area: '  Blok D  ',
      status: 'aman',
      notes: '  Aman terkendali  '
    });
    expect(entry.officerName).toBe('Pak Slamet');
    expect(entry.area).toBe('Blok D');
    expect(entry.notes).toBe('Aman terkendali');
    expect(isValidPatrolEntry(entry)).toBe(true);
  });

  it('menyusun ringkasan asisten dengan prioritas insiden di atas tanpa mengubah data', () => {
    const briefing = generatePatrolBriefing(entries);
    expect(briefing.overallLevel).toBe('siaga');
    expect(briefing.actionItems[0].priority).toBe('Tinggi');
    expect(briefing.actionItems[0].area).toBe('Blok C');
    expect(briefing.actionItems[1].priority).toBe('Sedang');
  });
});
