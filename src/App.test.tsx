import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { PatrolStorageError, STORAGE_KEY } from './services/patrolStorage';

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
    const heroImage = screen.getByRole('img', {
      name: /Ilustrasi 3D pos ronda dan patroli keamanan lingkungan/i
    });
    expect(heroImage).toBeInTheDocument();
    expect(heroImage).toHaveAttribute('src');

    const heroBadge = screen.getByTestId('hero-latest-status');
    expect(heroBadge).toHaveTextContent('Kondisi Terkini');
    expect(heroBadge).toHaveTextContent('Aman');

    fireEvent.click(screen.getByTestId('hero-cta-form'));
    expect(scrollIntoViewMock).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText(/Waktu Patroli/i)).toHaveFocus();

    fireEvent.click(screen.getByTestId('hero-cta-journal'));
    expect(scrollIntoViewMock).toHaveBeenCalledTimes(2);
  });
});
