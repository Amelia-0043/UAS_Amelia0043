export const KATEGORI_PRODUK = ['Atasan', 'Bawahan', 'Outer', 'Sepatu', 'Tas'];
export const GAYA_REKOMENDASI = ['Casual', 'Formal', 'Streetwear'];
export const TUJUAN_REKOMENDASI = ['Kuliah', 'Bekerja', 'Hangout'];
export const BATAS_TOTAL_STOK_MENIPIS = 50;
export const MAKS_ITEM_REKOMENDASI = 4;

const FORMAT_ANGKA = new Intl.NumberFormat('id-ID');

export function formatRupiah(angka) {
  const nilai = Number(angka) || 0;
  return 'Rp' + FORMAT_ANGKA.format(nilai);
}

export function formatAngka(angka) {
  return FORMAT_ANGKA.format(Number(angka) || 0);
}

export function statusStok(jumlah) {
  const stok = Number(jumlah) || 0;
  if (stok <= 0) return { label: 'Habis', kode: 'habis' };
  if (stok <= 5) return { label: 'Stok Terbatas', kode: 'terbatas' };
  return { label: 'Tersedia', kode: 'tersedia' };
}

export function warnaHex(warna) {
  const peta = {
    putih: '#ffffff',
    hitam: '#1c1c1c',
    navy: '#1f2a44',
    'abu-abu': '#9a9a9a',
    krem: '#efe3cf',
    'biru muda': '#a9c7e8',
    cokelat: '#7a5238',
    'merah bata': '#b5483a',
    'hijau sage': '#9caf88',
    'biru denim': '#4a6b9a',
  };
  return peta[String(warna || '').trim().toLowerCase()] || '#cccccc';
}

export function urutkanUkuran(daftar) {
  const unik = Array.from(new Set((daftar || []).map((u) => String(u))));
  const urutanHuruf = {
    xxs: 10, xs: 20, s: 30, m: 40, l: 50, xl: 60, xxl: 70, xxxl: 80,
  };
  const posisi = (ukuran) => {
    const kunci = ukuran.trim().toLowerCase();
    if (kunci in urutanHuruf) return urutanHuruf[kunci];
    if (/^\d+$/.test(kunci)) return 100 + parseInt(kunci, 10);
    if (kunci === 'all size') return 1000;
    return 500;
  };
  return unik.sort((a, b) => {
    const selisih = posisi(a) - posisi(b);
    return selisih !== 0 ? selisih : a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' });
  });
}

/** Mengubah path gambar database menjadi URL yang bisa dipakai browser. */
export function gambarUrl(gambar) {
  if (!gambar) return '/assets/img/products/placeholder.svg';
  const teks = String(gambar);
  if (teks.startsWith('data:') || teks.startsWith('http://') || teks.startsWith('https://') || teks.startsWith('/')) {
    return teks;
  }
  return '/' + teks.replace(/^\/+/, '');
}

export function teksAman(nilai) {
  return typeof nilai === 'string' ? nilai.trim() : '';
}

export function paramTunggal(nilai) {
  if (Array.isArray(nilai)) return typeof nilai[0] === 'string' ? nilai[0] : '';
  return typeof nilai === 'string' ? nilai : '';
}

export function urutanKategoriSql(kolom = 'p.kategori') {
  return `CASE ${kolom} WHEN 'Atasan' THEN 1 WHEN 'Bawahan' THEN 2 WHEN 'Outer' THEN 3 WHEN 'Sepatu' THEN 4 WHEN 'Tas' THEN 5 ELSE 6 END`;
}
