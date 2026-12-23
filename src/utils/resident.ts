import * as XLSX from 'xlsx';
import type {
  ResidentRecord,
  ResidentValidationResult,
  UserRole
} from '../types/auth';
import { sanitizePlainText } from './patrol';

export interface MappedRoleInfo {
  role: UserRole;
  jabatan_label: string;
}

/** Normalizes a resident name for case-insensitive matching. */
export function normalizeResidentName(name: string): string {
  return sanitizePlainText(name).replace(/\s+/g, ' ').toLowerCase();
}

/** Normalizes Indonesian phone numbers (+628..., 628..., 8..., 08...) to 08... format. */
export function normalizePhoneNumber(phone: string): string {
  const digits = sanitizePlainText(String(phone)).replace(/\D+/g, '');
  if (!digits) {
    return '';
  }
  if (digits.startsWith('620')) {
    return `0${digits.slice(3)}`;
  }
  if (digits.startsWith('62')) {
    return `0${digits.slice(2)}`;
  }
  if (digits.startsWith('8')) {
    return `0${digits}`;
  }
  return digits;
}

/** Maps the Excel KET column into system RBAC role and human-readable Indonesian label. */
export function mapKetToRoleAndLabel(ketRaw: string): MappedRoleInfo {
  const ket = sanitizePlainText(ketRaw).replace(/\s+/g, ' ').toLowerCase();

  if (!ket) {
    return { role: 'anggota', jabatan_label: 'Anggota' };
  }
  if (ket === 'admin') {
    return { role: 'admin', jabatan_label: 'Admin' };
  }
  if (ket === 'ketua') {
    return { role: 'ketua_rt', jabatan_label: 'Ketua' };
  }
  if (ket === 'wakil') {
    return { role: 'ketua_rt', jabatan_label: 'Wakil' };
  }
  if (ket.startsWith('sekre')) {
    const suffix = ket.replace(/^sekre(taris)?\s*/i, '').trim();
    return {
      role: 'ketua_rt',
      jabatan_label: suffix ? `Sekretaris ${suffix}` : 'Sekretaris'
    };
  }
  if (ket.startsWith('bend')) {
    const suffix = ket.replace(/^bend(ahara)?\s*/i, '').trim();
    return {
      role: 'ketua_rt',
      jabatan_label: suffix ? `Bendahara ${suffix}` : 'Bendahara'
    };
  }
  return { role: 'anggota', jabatan_label: 'Anggota' };
}

function findHeaderRowAndColumns(rows: unknown[][]): {
  headerRowIndex: number;
  noCol: number;
  nameCol: number;
  phoneCol: number;
  ketCol: number;
} | null {
  const maxScan = Math.min(rows.length, 6);

  for (let r = 0; r < maxScan; r += 1) {
    const row = rows[r];
    if (!Array.isArray(row)) continue;

    let noCol = -1;
    let nameCol = -1;
    let phoneCol = -1;
    let ketCol = -1;

    for (let c = 0; c < row.length; c += 1) {
      const cell = String(row[c] ?? '')
        .trim()
        .replace(/\s+/g, ' ')
        .toUpperCase();
      if (cell === 'NO' || cell === 'NO.') noCol = c;
      else if (cell === 'NAMA' || cell === 'NAMA LENGKAP') nameCol = c;
      else if (
        cell === 'NO. HP' ||
        cell === 'NO HP' ||
        cell === 'HP' ||
        cell === 'NOMOR HP' ||
        cell === 'WHATSAPP'
      ) {
        phoneCol = c;
      } else if (cell === 'KET' || cell === 'KETERANGAN' || cell === 'JABATAN') {
        ketCol = c;
      }
    }

    if (nameCol !== -1 && phoneCol !== -1) {
      return {
        headerRowIndex: r,
        noCol,
        nameCol,
        phoneCol,
        ketCol
      };
    }
  }

  return null;
}

/** Parses resident data from an uploaded .xlsx/.xls ArrayBuffer using SheetJS. */
export function parseResidentsFromArrayBuffer(
  buffer: ArrayBuffer
): ResidentValidationResult {
  const workbook = XLSX.read(buffer, { type: 'array' });
  let selectedSheetName = '';
  let selectedRows: unknown[][] = [];
  let headerInfo: ReturnType<typeof findHeaderRowAndColumns> = null;

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: ''
    });
    const found = findHeaderRowAndColumns(rows);
    if (found) {
      selectedSheetName = sheetName;
      selectedRows = rows;
      headerInfo = found;
      break;
    }
  }

  if (!headerInfo) {
    throw new Error(
      'Header tabel tidak ditemukan. Pastikan file Excel memiliki kolom NAMA, NO. HP, dan KET (misalnya di baris 2).'
    );
  }

  const residents: ResidentRecord[] = [];
  let autoNo = 1;

  for (let r = headerInfo.headerRowIndex + 1; r < selectedRows.length; r += 1) {
    const row = selectedRows[r];
    if (!Array.isArray(row)) continue;

    const rawName = sanitizePlainText(String(row[headerInfo.nameCol] ?? '')).replace(
      /\s+/g,
      ' '
    );
    const rawPhone = String(row[headerInfo.phoneCol] ?? '');
    const normalizedPhone = normalizePhoneNumber(rawPhone);

    if (!rawName || !normalizedPhone) {
      continue;
    }

    const rawNo =
      headerInfo.noCol !== -1 ? Number(row[headerInfo.noCol]) : Number.NaN;
    const no = Number.isFinite(rawNo) && rawNo > 0 ? rawNo : autoNo;
    autoNo += 1;

    const rawKet =
      headerInfo.ketCol !== -1
        ? sanitizePlainText(String(row[headerInfo.ketCol] ?? ''))
        : '';
    const mapped = mapKetToRoleAndLabel(rawKet);

    residents.push({
      no,
      nama: rawName,
      no_hp: normalizedPhone,
      ket: rawKet,
      role: mapped.role,
      jabatan_label: mapped.jabatan_label
    });
  }

  if (residents.length === 0) {
    throw new Error(
      'Tidak ada baris data penduduk valid yang ditemukan di dalam file Excel.'
    );
  }

  return {
    total: residents.length,
    residents,
    sheetName: selectedSheetName
  };
}
