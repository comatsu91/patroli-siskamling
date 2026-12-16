import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import {
  computePointerEffects,
  HERO_DEFAULT_VISUAL,
  HERO_VISUAL_MAP,
  resolveHeroVisual
} from './components/HeroSection';
import { PatrolStorageError, STORAGE_KEY } from './services/patrolStorage';
import type { PatrolEntry } from './types/patrol';

describe('App — Skenario Utama MVP Patroli Siskamling', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('menampilkan kondisi loading lalu memuat data jurnal awal', async () => {
    let resolveLoad!: (entries: never[]) => void;
    const deferredLoader = () =>
      new Promise<never[]>((resolve) => {
        resolveLoad = resolve;
      });

    render(<App loadEntries={deferredLoader} />);

    expect(screen.getByTestId('loading-state')).toBeInTheDocument();
    expect(screen.getByText(/Memuat data jurnal patroli/i)).toBeInTheDocument();

    resolveLoad([]);

    await waitFor(() => {
      expect(screen.getByTestId('empty-state-all')).toBeInTheDocument();
    });
  });

  it('menangani error pembacaan penyimpanan dan dapat memulihkan data contoh', async () => {
    window.localStorage.setItem(STORAGE_KEY, '{corrupted-json');

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('load-error')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Pulihkan Data Contoh/i }));

    await waitFor(() => {
      expect(screen.getByTestId('patrol-list')).toBeInTheDocument();
      expect(screen.getByTestId('summary-total')).toHaveTextContent('3');
    });
  });

  it('menolak pengiriman form kosong atau kurang panjang dan menampilkan pesan validasi', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('patrol-list')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Simpan Jurnal Patroli/i }));

    expect(
      screen.getByText('Nama petugas atau regu ronda wajib diisi.')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Area atau pos patroli wajib diisi.')
    ).toBeInTheDocument();
    expect(screen.getByTestId('summary-total')).toHaveTextContent('3');

    fireEvent.change(screen.getByLabelText(/Nama Petugas/i), {
      target: { value: 'AB' }
    });
    fireEvent.change(screen.getByLabelText(/Area \/ Pos/i), {
      target: { value: 'P1' }
    });
    fireEvent.click(screen.getByRole('radio', { name: /Perlu Perhatian/i }));
    fireEvent.change(screen.getByLabelText(/Catatan/i), {
      target: { value: 'Pendek' }
    });

    fireEvent.click(screen.getByRole('button', { name: /Simpan Jurnal Patroli/i }));

    expect(
      screen.getByText('Nama petugas minimal 3 karakter.')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Area atau pos patroli minimal 3 karakter.')
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Catatan lapangan minimal 10 karakter/i)
    ).toBeInTheDocument();
    expect(screen.getByTestId('summary-total')).toHaveTextContent('3');
  });

  it('mengirim form valid -> muncul di urutan teratas, ringkasan diperbarui, dan filter bekerja', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('patrol-list')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Nama Petugas/i), {
      target: { value: 'Regu Bima / Pak Joko' }
    });
    fireEvent.change(screen.getByLabelText(/Area \/ Pos/i), {
      target: { value: 'Pos Ronda Blok D' }
    });
    fireEvent.click(screen.getByRole('radio', { name: /Perlu Perhatian/i }));
    fireEvent.change(screen.getByLabelText(/Catatan/i), {
      target: {
        value: 'Lampu penerangan di pertigaan Blok D berkedip dan perlu diganti.'
      }
    });

    fireEvent.click(screen.getByRole('button', { name: /Simpan Jurnal Patroli/i }));

    await waitFor(() => {
      expect(screen.getByTestId('form-success')).toBeInTheDocument();
    });

    expect(screen.getByTestId('summary-total')).toHaveTextContent('4');
    expect(screen.getByTestId('summary-perlu-perhatian')).toHaveTextContent('2');

    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Pos Ronda Blok D');
    expect(items[0]).toHaveTextContent('Regu Bima / Pak Joko');

    fireEvent.click(screen.getByTestId('filter-aman'));
    expect(screen.getByTestId('patrol-list').children).toHaveLength(1);
    expect(screen.getByTestId('summary-total')).toHaveTextContent('4');

    fireEvent.click(screen.getByTestId('filter-perlu_perhatian'));
    expect(screen.getByTestId('patrol-list').children).toHaveLength(2);

    fireEvent.click(screen.getByTestId('filter-insiden'));
    expect(screen.getByTestId('patrol-list').children).toHaveLength(1);

    fireEvent.click(screen.getByTestId('filter-semua'));
    expect(screen.getByTestId('patrol-list').children).toHaveLength(4);
  });

  it('menangani error penyimpanan saat submit tanpa menghilangkan input pengguna', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('patrol-list')).toBeInTheDocument();
    });

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new PatrolStorageError('WRITE_ERROR', 'Storage penuh');
    });

    const officerInput = screen.getByLabelText(/Nama Petugas/i);
    fireEvent.change(officerInput, { target: { value: 'Pak Tono' } });
    fireEvent.change(screen.getByLabelText(/Area \/ Pos/i), {
      target: { value: 'Gerbang Barat' }
    });

    fireEvent.click(screen.getByRole('button', { name: /Simpan Jurnal Patroli/i }));

    await waitFor(() => {
      expect(screen.getByTestId('form-error')).toBeInTheDocument();
    });

    expect(officerInput).toHaveValue('Pak Tono');
  });

  it('mewajibkan konfirmasi sebelum mengosongkan daftar dan menyusun ringkasan asisten dengan aman', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('patrol-list')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('generate-briefing-btn'));
    expect(screen.getByTestId('assistant-briefing')).toBeInTheDocument();
    expect(
      screen.getByText(/tanpa API key\/secret di frontend/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('request-clear-btn'));
    expect(screen.getByTestId('confirm-clear-dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('confirm-clear-cancel'));
    expect(screen.queryByTestId('confirm-clear-dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('summary-total')).toHaveTextContent('3');

    fireEvent.click(screen.getByTestId('request-clear-btn'));
    fireEvent.click(screen.getByTestId('confirm-clear-yes'));

    await waitFor(() => {
      expect(screen.getByTestId('empty-state-all')).toBeInTheDocument();
      expect(screen.getByTestId('assistant-empty')).toBeInTheDocument();
      expect(screen.queryByTestId('assistant-briefing')).not.toBeInTheDocument();
    });
  });

  it('menampilkan hero section 3D, badge kondisi terkini, dan aksi cepat ke form serta jurnal', async () => {
    const scrollIntoViewMock = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoViewMock;

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('patrol-list')).toBeInTheDocument();
    });

    expect(screen.getByTestId('hero-section')).toBeInTheDocument();
    const heroImage = screen.getByTestId('hero-3d-image');
    expect(heroImage).toBeInTheDocument();
    expect(heroImage).toHaveAttribute('src', HERO_VISUAL_MAP.aman.src);
    expect(heroImage).toHaveAttribute('width', '720');
    expect(heroImage).toHaveAttribute('height', '540');
    expect(heroImage).toHaveAttribute('loading', 'eager');
    expect(heroImage).toHaveAttribute('decoding', 'async');
    expect(screen.getByTestId('hero-3d-frame')).toHaveAttribute(
      'data-visual-tone',
      'safe'
    );
    expect(screen.getByTestId('hero-3d-scene')).toHaveClass(
      'hero-3d-scene--safe'
    );
    expect(screen.getByTestId('hero-safe-ambient')).toBeInTheDocument();

    const heroBadge = screen.getByTestId('hero-latest-status');
    expect(heroBadge).toHaveTextContent('Kondisi Terkini');
    expect(heroBadge).toHaveTextContent('Aman');

    fireEvent.click(screen.getByTestId('hero-cta-form'));
    expect(scrollIntoViewMock).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText(/Waktu Patroli/i)).toHaveFocus();

    fireEvent.click(screen.getByTestId('hero-cta-journal'));
    expect(scrollIntoViewMock).toHaveBeenCalledTimes(2);
  });

  it('mengganti visual 3D HeroSection untuk kondisi pantauan dan insiden serta memakai fallback aman', async () => {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const monitoringEntries: PatrolEntry[] = [
      {
        id: 'm-1',
        patrolAt: oneHourAgo,
        officerName: 'Pak Hendra',
        area: 'Gang Kenanga',
        status: 'perlu_perhatian',
        notes: 'Lampu PJU di pertigaan Gang Kenanga berkedip.',
        createdAt: oneHourAgo
      }
    ];

    const { unmount } = render(
      <App loadEntries={() => Promise.resolve(monitoringEntries)} />
    );

    await waitFor(() => {
      expect(screen.getByTestId('hero-3d-frame')).toHaveAttribute(
        'data-visual-tone',
        'warning'
      );
    });

    expect(screen.getByTestId('hero-3d-image')).toHaveAttribute(
      'src',
      HERO_VISUAL_MAP.perlu_perhatian.src
    );

    // Tambah laporan Insiden baru -> visual hero langsung berubah ke aset Insiden
    fireEvent.change(screen.getByLabelText(/Nama Petugas/i), {
      target: { value: 'Regu Siaga' }
    });
    fireEvent.change(screen.getByLabelText(/Area \/ Pos/i), {
      target: { value: 'Gerbang Selatan' }
    });
    fireEvent.click(screen.getByRole('radio', { name: /Insiden/i }));
    fireEvent.change(screen.getByLabelText(/Catatan/i), {
      target: { value: 'Gerbang selatan didapati terbuka dan ada orang mencurigakan.' }
    });
    fireEvent.click(screen.getByRole('button', { name: /Simpan Jurnal Patroli/i }));

    await waitFor(() => {
      expect(screen.getByTestId('hero-3d-frame')).toHaveAttribute(
        'data-visual-tone',
        'danger'
      );
    });
    expect(screen.getByTestId('hero-3d-image')).toHaveAttribute(
      'src',
      HERO_VISUAL_MAP.insiden.src
    );

    unmount();

    // Saat belum ada data -> fallback aman ke gambar default
    render(<App loadEntries={() => Promise.resolve([])} />);
    await waitFor(() => {
      expect(screen.getByTestId('empty-state-all')).toBeInTheDocument();
    });
    expect(screen.getByTestId('hero-3d-frame')).toHaveAttribute(
      'data-visual-tone',
      'neutral'
    );
    expect(screen.getByTestId('hero-3d-image')).toHaveAttribute(
      'src',
      HERO_DEFAULT_VISUAL.src
    );

    // Status tidak dikenali atau sedang loading -> fallback aman ke gambar default
    expect(resolveHeroVisual('status_tidak_dikenali', false)).toEqual(
      HERO_DEFAULT_VISUAL
    );
    expect(resolveHeroVisual('insiden', true)).toEqual(HERO_DEFAULT_VISUAL);
  });

  it('menggerakkan sorot cahaya senter dan kepala petugas secara terukur di dalam bingkai HeroSection', async () => {
    const incidentEntries: PatrolEntry[] = [
      {
        id: 'inc-1',
        patrolAt: new Date().toISOString(),
        officerName: 'Regu Garuda',
        area: 'Pos Utama',
        status: 'insiden',
        notes: 'Pintu gerbang rusak dan butuh koordinasi segera.',
        createdAt: new Date().toISOString()
      }
    ];

    render(<App loadEntries={() => Promise.resolve(incidentEntries)} />);

    await waitFor(() => {
      expect(screen.getByTestId('hero-3d-frame')).toHaveAttribute(
        'data-visual-tone',
        'danger'
      );
    });

    const canvas = screen.getByTestId('hero-3d-canvas');
    expect(screen.queryByTestId('hero-safe-ambient')).not.toBeInTheDocument();
    expect(screen.getByTestId('hero-officer-head')).toHaveAttribute(
      'src',
      HERO_VISUAL_MAP.insiden.src
    );
    expect(screen.getByTestId('hero-flashlight-beam')).toBeInTheDocument();
    expect(screen.getByTestId('hero-flashlight-glow')).toBeInTheDocument();

    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 300,
      right: 400,
      bottom: 300,
      x: 0,
      y: 0,
      toJSON: () => ({})
    });

    // Gerakan pointer touch tidak mengaktifkan sorot senter desktop
    const touchMove = new MouseEvent('pointermove', {
      bubbles: true,
      clientX: 320,
      clientY: 150
    });
    Object.assign(touchMove, { pointerType: 'touch' });
    fireEvent(canvas, touchMove);
    expect(canvas.style.getPropertyValue('--beam-opacity')).toBe('0');

    // Gerakan mouse di dalam bingkai mengaktifkan sorot dan menggeser kepala
    const mouseMove = new MouseEvent('pointermove', {
      bubbles: true,
      clientX: 340,
      clientY: 120
    });
    Object.assign(mouseMove, { pointerType: 'mouse' });
    fireEvent(canvas, mouseMove);
    expect(canvas.style.getPropertyValue('--beam-opacity')).toBe('1');
    expect(canvas.style.getPropertyValue('--pointer-x')).toBe('85.00%');
    expect(canvas.style.getPropertyValue('--pointer-y')).toBe('40.00%');
    expect(canvas.style.getPropertyValue('--head-rotate')).not.toBe('0deg');

    // Keluar dari bingkai mereset sorot dan posisi kepala ke normal
    fireEvent.pointerLeave(canvas);
    expect(canvas.style.getPropertyValue('--beam-opacity')).toBe('0');
    expect(canvas.style.getPropertyValue('--head-rotate')).toBe('0deg');
    expect(canvas.style.getPropertyValue('--head-shift-x')).toBe('0px');
    expect(canvas.style.getPropertyValue('--head-shift-y')).toBe('0px');

    // Pastikan nilai efek pointer ter-clamp aman di batas bingkai & sudut maksimal ±5deg
    const clampedHigh = computePointerEffects(
      1.8,
      1.5,
      HERO_VISUAL_MAP.insiden.anchor
    );
    expect(clampedHigh.pointerX).toBe('100.00%');
    expect(clampedHigh.pointerY).toBe('100.00%');
    expect(clampedHigh.headRotate).toBe('5.00deg');
    expect(clampedHigh.headShiftX).toBe('2.22px');
    expect(clampedHigh.headShiftY).toBe('1.09px');

    const clampedLow = computePointerEffects(
      -0.5,
      -0.5,
      HERO_VISUAL_MAP.insiden.anchor
    );
    expect(clampedLow.pointerX).toBe('0.00%');
    expect(clampedLow.pointerY).toBe('0.00%');
    expect(clampedLow.headRotate).toBe('-4.69deg');
  });
});
