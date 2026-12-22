<?php
/**
 * Fungsi bantu yang dipakai di halaman customer dan admin.
 */

const KATEGORI_PRODUK = ['Atasan', 'Bawahan', 'Outer', 'Sepatu', 'Tas'];

// Produk dianggap stoknya menipis di dashboard jika total stok semua toko <= nilai ini.
const BATAS_TOTAL_STOK_MENIPIS = 50;

// Pilihan yang valid untuk fitur Rekomendasi Outfit AI.
const GAYA_REKOMENDASI = ['Casual', 'Formal', 'Streetwear'];
const TUJUAN_REKOMENDASI = ['Kuliah', 'Bekerja', 'Hangout'];

/**
 * Mengubah teks menjadi aman untuk ditampilkan di HTML (mencegah XSS).
 */
function e($teks): string
{
    return htmlspecialchars((string) $teks, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/**
 * Memformat angka menjadi Rupiah, contoh: 189000 -> Rp189.000.
 */
function format_rupiah($angka): string
{
    return 'Rp' . number_format((float) $angka, 0, ',', '.');
}

/**
 * Memformat angka dengan pemisah ribuan, contoh: 3296 -> 3.296.
 */
function format_angka($angka): string
{
    return number_format((float) $angka, 0, ',', '.');
}

/**
 * Menentukan status stok:
 * 0 = Habis, 1-5 = Stok Terbatas, lebih dari 5 = Tersedia.
 *
 * @return array{label: string, kode: string}
 */
function status_stok(int $jumlah): array
{
    if ($jumlah <= 0) {
        return ['label' => 'Habis', 'kode' => 'habis'];
    }
    if ($jumlah <= 5) {
        return ['label' => 'Stok Terbatas', 'kode' => 'terbatas'];
    }
    return ['label' => 'Tersedia', 'kode' => 'tersedia'];
}

/**
 * Warna swatch untuk pilihan warna pada kartu produk.
 * Warna yang tidak dikenal memakai abu-abu netral.
 */
function warna_hex(string $warna): string
{
    $peta = [
        'putih'       => '#ffffff',
        'hitam'       => '#1c1c1c',
        'navy'        => '#1f2a44',
        'abu-abu'     => '#9a9a9a',
        'krem'        => '#efe3cf',
        'biru muda'   => '#a9c7e8',
        'cokelat'     => '#7a5238',
        'merah bata'  => '#b5483a',
        'hijau sage'  => '#9caf88',
        'biru denim'  => '#4a6b9a',
    ];

    return $peta[strtolower(trim($warna))] ?? '#cccccc';
}

/**
 * Mengurutkan pilihan ukuran agar rapi: S, M, L, XL, 30, 32, ..., All Size.
 */
function urutkan_ukuran(array $daftar): array
{
    $daftar = array_values(array_unique($daftar));
    $urutanHuruf = [
        'xxs' => 10, 'xs' => 20, 's' => 30, 'm' => 40, 'l' => 50,
        'xl' => 60, 'xxl' => 70, 'xxxl' => 80,
    ];

    $posisi = static function (string $ukuran) use ($urutanHuruf): array {
        $kunci = strtolower(trim($ukuran));
        if (isset($urutanHuruf[$kunci])) {
            return [$urutanHuruf[$kunci], $ukuran];
        }
        if (ctype_digit($kunci)) {
            return [100 + (int) $kunci, $ukuran];
        }
        if ($kunci === 'all size') {
            return [1000, $ukuran];
        }
        return [500, $ukuran];
    };

    usort($daftar, static function (string $a, string $b) use ($posisi): int {
        [$posA, $teksA] = $posisi($a);
        [$posB, $teksB] = $posisi($b);
        return $posA === $posB ? strnatcasecmp($teksA, $teksB) : ($posA <=> $posB);
    });

    return $daftar;
}

/**
 * Mengembalikan path gambar produk. Jika file tidak ditemukan, pakai placeholder.
 */
function gambar_produk(string $gambar, string $rootPrefix = ''): string
{
    $relatif = ltrim(str_replace('\\', '/', $gambar), '/');
    if ($relatif !== '' && is_file(__DIR__ . '/../' . $relatif)) {
        return $rootPrefix . $relatif;
    }
    return $rootPrefix . 'assets/img/products/placeholder.svg';
}
