import type { ResidentRecord } from '../types/auth';
import { mapKetToRoleAndLabel, normalizePhoneNumber } from '../utils/resident';

interface RawResidentSeed {
  no: number;
  nama: string;
  no_hp: string;
  ket: string;
}

/** Built-in seed extracted from contoh data penduduk.xlsx (Sheet1, rows 3–39). */
const RAW_RESIDENTS: readonly RawResidentSeed[] = [
  { no: 1, nama: 'AFFRIZA', no_hp: '+6281392260957', ket: 'sekre 1' },
  { no: 2, nama: 'AGRESE', no_hp: '+62882003076757', ket: '' },
  { no: 3, nama: 'AIRLANGGA', no_hp: '+6288232955982', ket: 'ketua' },
  { no: 4, nama: 'UNA', no_hp: '+6285713770988', ket: '' },
  { no: 5, nama: 'BELLA', no_hp: '+62882008906655', ket: '' },
  { no: 6, nama: 'AMANDHA', no_hp: '+6281295833581', ket: '' },
  { no: 7, nama: 'ANDIN', no_hp: '+6285713532373', ket: '' },
  { no: 8, nama: 'YOFI', no_hp: '+6288232847165', ket: '' },
  { no: 9, nama: 'ARZA', no_hp: '+6282225753639', ket: '' },
  { no: 10, nama: 'AURA', no_hp: '+6288226506250', ket: '' },
  { no: 11, nama: 'BASTIAN', no_hp: '+628816808152', ket: 'admin' },
  { no: 12, nama: 'BINTANG', no_hp: '+6285642420739', ket: 'bend 2' },
  { no: 13, nama: 'JUFITA', no_hp: '+6288221654559', ket: 'bend 1' },
  { no: 14, nama: 'ESTI', no_hp: '+6285606184008', ket: '' },
  { no: 15, nama: 'GIO', no_hp: '+628816737048', ket: '' },
  { no: 16, nama: 'RIKA', no_hp: '+6281295843678', ket: '' },
  { no: 17, nama: 'ANGGEL', no_hp: '+62882005168288', ket: '' },
  { no: 18, nama: 'KEYSHA', no_hp: '+6287786110047', ket: '' },
  { no: 19, nama: 'ISTARA', no_hp: '+6288985100717', ket: '' },
  { no: 20, nama: 'MITA', no_hp: '+6289505747010', ket: '' },
  { no: 21, nama: 'NABILA', no_hp: '+6285813228654', ket: '' },
  { no: 22, nama: 'NAZWA', no_hp: '+6282136616752', ket: '' },
  { no: 23, nama: 'PRAYOGA', no_hp: '+6281327495941', ket: 'wakil' },
  { no: 24, nama: "NISA'A", no_hp: '+6281918739526', ket: 'sekre 2' },
  { no: 25, nama: 'RAHMA', no_hp: '+6287831676167', ket: '' },
  { no: 26, nama: 'REYGINA', no_hp: '+628812962386', ket: '' },
  { no: 27, nama: 'RIZKA', no_hp: '+6281225538919', ket: '' },
  { no: 28, nama: 'SALMA', no_hp: '+6282137388407', ket: '' },
  { no: 29, nama: 'SARAH', no_hp: '+6281391521547', ket: '' },
  { no: 30, nama: 'SHANDY', no_hp: '+6285647130276', ket: '' },
  { no: 31, nama: 'SYIFA', no_hp: '+6287872887072', ket: '' },
  { no: 32, nama: 'VERA', no_hp: '+6282314770150', ket: '' },
  { no: 33, nama: 'WILDAN', no_hp: '+628895952789', ket: '' },
  { no: 34, nama: 'YUNI', no_hp: '+6281228245421', ket: '' },
  { no: 35, nama: 'ZAHRA', no_hp: '+6281336818178', ket: '' },
  { no: 36, nama: 'ZASKIA', no_hp: '+6288232895589', ket: '' },
  { no: 37, nama: 'ZULAIKHA', no_hp: '+6281327862225', ket: '' }
];

export const SEED_RESIDENTS: readonly ResidentRecord[] = RAW_RESIDENTS.map(
  (row) => {
    const mapped = mapKetToRoleAndLabel(row.ket);
    return {
      no: row.no,
      nama: row.nama,
      no_hp: normalizePhoneNumber(row.no_hp),
      ket: row.ket,
      role: mapped.role,
      jabatan_label: mapped.jabatan_label
    };
  }
);
