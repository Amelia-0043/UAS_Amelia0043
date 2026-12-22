<?php
/**
 * Kelola Stok: pilih toko, lalu ubah jumlah stok setiap varian di toko tersebut.
 */
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth.php';

wajib_login_admin();

$maksStok = 1000000;
$metode = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$errors = [];
$idTidakValid = [];
$nilaiStok = [];

// ---------------------------------------------------------------------------
// 1. Ambil daftar toko
// ---------------------------------------------------------------------------
$stmt = $pdo->prepare('SELECT id_store, nama_toko, lokasi FROM stores ORDER BY id_store');
$stmt->execute();
$daftarToko = $stmt->fetchAll();

$idTokoTerpilih = $daftarToko ? (int) $daftarToko[0]['id_store'] : 0;

/**
 * Mencari data toko berdasarkan id pada daftar toko.
 */
$cariToko = static function (int $id, array $daftar): ?array {
    foreach ($daftar as $toko) {
        if ((int) $toko['id_store'] === $id) {
            return $toko;
        }
    }
    return null;
};

if ($metode === 'POST') {
    $idPost = filter_var($_POST['id_store'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    $tokoPost = $idPost !== false ? $cariToko((int) $idPost, $daftarToko) : null;
    if (!$tokoPost) {
        set_flash('danger', 'Toko yang dipilih tidak ditemukan.');
        header('Location: stok.php');
        exit;
    }
    $idTokoTerpilih = (int) $tokoPost['id_store'];

    if (!csrf_valid($_POST['csrf_token'] ?? null)) {
        set_flash('danger', 'Sesi formulir sudah berakhir. Silakan coba lagi.');
        header('Location: stok.php?toko=' . $idTokoTerpilih);
        exit;
    }
} else {
    $idGet = (string) ($_GET['toko'] ?? '');
    if ($idGet !== '' && ctype_digit($idGet)) {
        $tokoGet = $cariToko((int) $idGet, $daftarToko);
        if ($tokoGet) {
            $idTokoTerpilih = (int) $tokoGet['id_store'];
        }
    }
}

$tokoTerpilih = $cariToko($idTokoTerpilih, $daftarToko);

// ---------------------------------------------------------------------------
// 2. Ambil semua varian beserta stoknya di toko terpilih
// ---------------------------------------------------------------------------
$daftarVarian = [];
if ($tokoTerpilih) {
    $stmt = $pdo->prepare(
        'SELECT v.id_variant, v.warna, v.ukuran, p.nama_produk, p.kategori,
                COALESCE(i.jumlah_stok, 0) AS jumlah_stok
         FROM product_variants v
         JOIN products p ON p.id_product = v.id_product
         LEFT JOIN inventory i ON i.id_variant = v.id_variant AND i.id_store = ?
         ORDER BY p.kategori, p.nama_produk, v.id_variant'
    );
    $stmt->execute([$idTokoTerpilih]);
    $daftarVarian = $stmt->fetchAll();

    foreach ($daftarVarian as $varian) {
        $idVarian = (int) $varian['id_variant'];
        $nilaiStok[$idVarian] = (string) (int) $varian['jumlah_stok'];
    }
}

// ---------------------------------------------------------------------------
// 3. Proses simpan stok (POST)
// ---------------------------------------------------------------------------
if ($metode === 'POST' && $tokoTerpilih) {
    $inputStok = $_POST['stok'] ?? [];
    $inputStok = is_array($inputStok) ? $inputStok : [];
    $perubahan = [];
    $jumlahError = 0;

    foreach ($daftarVarian as $varian) {
        $idVarian = (int) $varian['id_variant'];
        $mentah = $inputStok[$idVarian] ?? '';
        $teks = is_string($mentah) || is_int($mentah) ? trim((string) $mentah) : '';

        $nilaiValid = filter_var($teks, FILTER_VALIDATE_INT, [
            'options' => ['min_range' => 0, 'max_range' => $maksStok],
        ]);

        if ($teks === '' || $nilaiValid === false) {
            $idTidakValid[$idVarian] = true;
            $jumlahError++;
            if (count($errors) < 10) {
                $errors[] = 'Stok ' . $varian['nama_produk'] . ' (' . $varian['warna'] . ', ukuran '
                    . $varian['ukuran'] . ') harus berupa angka bulat 0 sampai ' . format_angka($maksStok) . '.';
            }
            $nilaiStok[$idVarian] = $teks;
        } else {
            $perubahan[$idVarian] = (int) $nilaiValid;
            $nilaiStok[$idVarian] = $teks;
        }
    }

    if ($jumlahError > count($errors)) {
        $errors[] = 'Masih ada ' . ($jumlahError - count($errors)) . ' isian stok lain yang tidak valid.';
    }

    if (!$errors) {
        try {
            $pdo->beginTransaction();

            // Upsert: perbarui stok jika baris sudah ada, atau buat baru jika belum ada.
            $stmtSimpan = $pdo->prepare(
                'INSERT INTO inventory (id_variant, id_store, jumlah_stok)
                 VALUES (?, ?, ?)
                 ON DUPLICATE KEY UPDATE jumlah_stok = ?'
            );

            foreach ($daftarVarian as $varian) {
                $idVarian = (int) $varian['id_variant'];
                $jumlah = $perubahan[$idVarian];
                $stmtSimpan->execute([$idVarian, $idTokoTerpilih, $jumlah, $jumlah]);
            }

            $pdo->commit();

            set_flash('success', 'Stok untuk ' . $tokoTerpilih['nama_toko'] . ' berhasil diperbarui.');
            header('Location: stok.php?toko=' . $idTokoTerpilih);
            exit;
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            error_log('Gagal menyimpan stok: ' . $e->getMessage());
            $errors[] = 'Stok gagal disimpan karena kesalahan database. Silakan coba lagi.';
        }
    }
}

// ---------------------------------------------------------------------------
// 4. Tampilkan halaman
// ---------------------------------------------------------------------------
$pageTitle = 'Kelola Stok';
$rootPrefix = '../';
$activeNav = '';
require __DIR__ . '/../includes/header.php';

$halamanAdmin = 'stok';
require __DIR__ . '/_nav.php';
?>

<section class="admin-section">
    <div class="container">
        <div class="admin-heading">
            <div>
                <h1 class="admin-title">Kelola Stok</h1>
                <p class="admin-subtitle">Pilih toko, lalu ubah jumlah stok setiap varian di toko tersebut.</p>
            </div>
        </div>

        <?php require __DIR__ . '/_flash.php'; ?>

        <?php if (!$daftarToko): ?>
            <div class="admin-panel">
                <div class="empty-inline">
                    <p class="mb-0">Belum ada data toko yang dapat dikelola.</p>
                </div>
            </div>
        <?php else: ?>
            <div class="stok-filter-panel">
                <form method="get" action="stok.php" class="stok-filter-form">
                    <div>
                        <label for="pilihTokoStok" class="form-label">Pilih Toko</label>
                        <select class="form-select" id="pilihTokoStok" name="toko">
                            <?php foreach ($daftarToko as $toko): ?>
                                <option value="<?= (int) $toko['id_store'] ?>"<?= (int) $toko['id_store'] === $idTokoTerpilih ? ' selected' : '' ?>>
                                    <?= e($toko['nama_toko']) ?> - <?= e($toko['lokasi']) ?>
                                </option>
                            <?php endforeach; ?>
                        </select>
                    </div>
                    <button type="submit" class="btn btn-outline-hm">Tampilkan Stok</button>
                </form>
            </div>

            <?php if ($errors): ?>
                <div class="alert alert-danger admin-alert" role="alert">
                    <p class="fw-semibold mb-1">Stok belum disimpan. Periksa kembali isian berikut:</p>
                    <ul class="mb-0 ps-3">
                        <?php foreach ($errors as $pesanError): ?>
                            <li><?= e($pesanError) ?></li>
                        <?php endforeach; ?>
                    </ul>
                </div>
            <?php endif; ?>

            <?php if (!$daftarVarian): ?>
                <div class="admin-panel">
                    <div class="empty-inline">
                        <p class="mb-0">Belum ada varian produk yang dapat diatur stoknya.</p>
                    </div>
                </div>
            <?php else: ?>
                <form method="post" action="stok.php" class="admin-form">
                    <?= csrf_field() ?>
                    <input type="hidden" name="id_store" value="<?= (int) $idTokoTerpilih ?>">

                    <div class="admin-panel">
                        <div class="admin-panel-header stok-panel-header">
                            <div>
                                <h2 class="admin-panel-title">Stok <?= e($tokoTerpilih['nama_toko']) ?></h2>
                                <p class="admin-panel-hint">
                                    <?= e($tokoTerpilih['lokasi']) ?> &middot; <?= count($daftarVarian) ?> varian.
                                    Perubahan hanya berlaku untuk toko ini.
                                </p>
                            </div>
                            <button type="submit" class="btn btn-hm">Simpan Perubahan</button>
                        </div>

                        <p class="table-scroll-hint d-md-none">Geser tabel ke samping bila kolom stok terpotong.</p>
                        <div class="table-responsive stock-table-wrap" tabindex="0" role="region" aria-label="Tabel stok varian di toko terpilih">
                            <table class="table table-admin stock-table align-middle">
                                <thead>
                                    <tr>
                                        <th scope="col">Produk</th>
                                        <th scope="col">Warna</th>
                                        <th scope="col">Ukuran</th>
                                        <th scope="col" class="text-end">Jumlah Stok</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <?php foreach ($daftarVarian as $varian): ?>
                                        <?php
                                        $idVarian = (int) $varian['id_variant'];
                                        $tidakValid = isset($idTidakValid[$idVarian]);
                                        ?>
                                        <tr>
                                            <td>
                                                <span class="fw-semibold"><?= e($varian['nama_produk']) ?></span>
                                                <div class="cell-note"><?= e($varian['kategori']) ?></div>
                                            </td>
                                            <td><?= e($varian['warna']) ?></td>
                                            <td><?= e($varian['ukuran']) ?></td>
                                            <td class="text-end">
                                                <input type="number"
                                                       class="form-control stok-input<?= $tidakValid ? ' is-invalid' : '' ?>"
                                                       name="stok[<?= $idVarian ?>]"
                                                       value="<?= e($nilaiStok[$idVarian] ?? '0') ?>"
                                                       min="0" max="<?= (int) $maksStok ?>" step="1" inputmode="numeric"
                                                       aria-label="Stok <?= e($varian['nama_produk'] . ', ' . $varian['warna'] . ', ukuran ' . $varian['ukuran']) ?>"
                                                       required>
                                            </td>
                                        </tr>
                                    <?php endforeach; ?>
                                </tbody>
                            </table>
                        </div>

                        <div class="admin-panel-footer stok-panel-footer">
                            <span class="cell-note">
                                Nilai stok harus berupa angka bulat 0 sampai <?= e(format_angka($maksStok)) ?>.
                            </span>
                            <button type="submit" class="btn btn-hm">Simpan Perubahan</button>
                        </div>
                    </div>
                </form>
            <?php endif; ?>
        <?php endif; ?>
    </div>
</section>

<?php require __DIR__ . '/../includes/footer.php'; ?>
