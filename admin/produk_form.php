<?php
/**
 * Form tambah / ubah produk beserta varian warna dan ukuran.
 *
 * - Tanpa ?id  : tambah produk baru.
 * - Dengan ?id : ubah produk yang sudah ada.
 *
 * Saat mengubah produk, varian lama yang masih ada mempertahankan stoknya,
 * varian baru mendapat stok 0 di semua toko, dan varian yang dihapus dari
 * daftar akan dihapus beserta stoknya.
 */
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth.php';

wajib_login_admin();

// Kunci pembanding varian (tidak membedakan huruf besar/kecil, sama seperti collation database).
$kunciVarian = static function (string $warna, string $ukuran): string {
    $warna = function_exists('mb_strtolower') ? mb_strtolower(trim($warna)) : strtolower(trim($warna));
    $ukuran = function_exists('mb_strtolower') ? mb_strtolower(trim($ukuran)) : strtolower(trim($ukuran));
    return $warna . '|' . $ukuran;
};

$ambilTeks = static function ($nilai): string {
    return is_string($nilai) ? trim($nilai) : '';
};

$hitungPanjang = static function (string $teks): int {
    return function_exists('mb_strlen') ? mb_strlen($teks) : strlen($teks);
};

// ---------------------------------------------------------------------------
// 1. Tentukan mode (tambah / ubah) dan pastikan produk yang diubah ada
// ---------------------------------------------------------------------------
$metode = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$sumberId = $metode === 'POST' ? ($_POST['id_product'] ?? '') : ($_GET['id'] ?? '');
$sumberId = is_string($sumberId) ? $sumberId : '';

if ($sumberId !== '' && !ctype_digit($sumberId)) {
    set_flash('danger', 'Produk tidak ditemukan.');
    header('Location: produk.php');
    exit;
}

$idProduk = $sumberId === '' ? 0 : (int) $sumberId;
$modeUbah = $idProduk > 0;

$produkLama = null;
$varianLama = [];
$semuaIdToko = [];

if ($modeUbah) {
    $stmt = $pdo->prepare(
        'SELECT id_product, nama_produk, kategori, deskripsi, harga, gambar
         FROM products
         WHERE id_product = ?'
    );
    $stmt->execute([$idProduk]);
    $produkLama = $stmt->fetch();

    if (!$produkLama) {
        set_flash('danger', 'Produk tidak ditemukan.');
        header('Location: produk.php');
        exit;
    }

    $stmt = $pdo->prepare(
        'SELECT id_variant, warna, ukuran
         FROM product_variants
         WHERE id_product = ?
         ORDER BY id_variant'
    );
    $stmt->execute([$idProduk]);
    $varianLama = $stmt->fetchAll();
}

$stmt = $pdo->prepare('SELECT id_store FROM stores ORDER BY id_store');
$stmt->execute();
$semuaIdToko = array_map('intval', array_column($stmt->fetchAll(), 'id_store'));

// ---------------------------------------------------------------------------
// 2. Nilai awal form
// ---------------------------------------------------------------------------
if ($modeUbah) {
    $form = [
        'nama_produk' => $produkLama['nama_produk'],
        'kategori'    => $produkLama['kategori'],
        'harga'       => (string) (int) $produkLama['harga'],
        'deskripsi'   => $produkLama['deskripsi'],
    ];
    $formVarian = [];
    foreach ($varianLama as $varian) {
        $formVarian[] = ['warna' => $varian['warna'], 'ukuran' => $varian['ukuran']];
    }
    if (!$formVarian) {
        $formVarian[] = ['warna' => '', 'ukuran' => ''];
    }
} else {
    $form = [
        'nama_produk' => '',
        'kategori'    => '',
        'harga'       => '',
        'deskripsi'   => '',
    ];
    $formVarian = [['warna' => '', 'ukuran' => '']];
}

$errors = [];

// ---------------------------------------------------------------------------
// 3. Proses simpan (POST)
// ---------------------------------------------------------------------------
if ($metode === 'POST') {
    if (!csrf_valid($_POST['csrf_token'] ?? null)) {
        set_flash('danger', 'Sesi formulir sudah berakhir. Silakan coba lagi.');
        header('Location: ' . ($modeUbah ? 'produk_form.php?id=' . $idProduk : 'produk_form.php'));
        exit;
    }

    // Ambil input teks dengan aman
    $form['nama_produk'] = $ambilTeks($_POST['nama_produk'] ?? '');
    $form['kategori'] = $ambilTeks($_POST['kategori'] ?? '');
    $form['harga'] = $ambilTeks($_POST['harga'] ?? '');
    $form['deskripsi'] = $ambilTeks($_POST['deskripsi'] ?? '');

    // Validasi informasi produk
    if ($form['nama_produk'] === '') {
        $errors[] = 'Nama produk wajib diisi.';
    } elseif ($hitungPanjang($form['nama_produk']) > 120) {
        $errors[] = 'Nama produk maksimal 120 karakter.';
    }

    if (!in_array($form['kategori'], KATEGORI_PRODUK, true)) {
        $errors[] = 'Pilih kategori produk yang valid.';
    }

    $hargaValid = filter_var($form['harga'], FILTER_VALIDATE_INT, [
        'options' => ['min_range' => 0, 'max_range' => 1000000000],
    ]);
    if ($form['harga'] === '' || $hargaValid === false) {
        $errors[] = 'Harga wajib berupa angka bulat antara 0 sampai 1.000.000.000.';
    }

    if ($form['deskripsi'] === '') {
        $errors[] = 'Deskripsi produk wajib diisi.';
    } elseif ($hitungPanjang($form['deskripsi']) > 2000) {
        $errors[] = 'Deskripsi produk maksimal 2000 karakter.';
    }

    // Validasi varian warna & ukuran
    $warnaInput = $_POST['varian_warna'] ?? [];
    $ukuranInput = $_POST['varian_ukuran'] ?? [];
    $warnaInput = is_array($warnaInput) ? array_values($warnaInput) : [];
    $ukuranInput = is_array($ukuranInput) ? array_values($ukuranInput) : [];

    $jumlahBaris = max(count($warnaInput), count($ukuranInput));
    if ($jumlahBaris > 100) {
        $errors[] = 'Jumlah varian maksimal 100 baris.';
        $jumlahBaris = 100;
    }

    $barisVarian = [];
    for ($i = 0; $i < $jumlahBaris; $i++) {
        $warna = $ambilTeks($warnaInput[$i] ?? '');
        $ukuran = $ambilTeks($ukuranInput[$i] ?? '');

        // Baris yang kedua kolomnya kosong diabaikan.
        if ($warna === '' && $ukuran === '') {
            continue;
        }
        $barisVarian[] = ['warna' => $warna, 'ukuran' => $ukuran];
    }

    if (!$barisVarian) {
        $errors[] = 'Tambahkan minimal satu varian warna dan ukuran.';
        $formVarian = [['warna' => '', 'ukuran' => '']];
    } else {
        $kunciTerpakai = [];
        foreach ($barisVarian as $indeks => $baris) {
            $nomorBaris = $indeks + 1;

            if ($baris['warna'] === '' || $baris['ukuran'] === '') {
                $errors[] = 'Baris varian ke-' . $nomorBaris . ': warna dan ukuran wajib diisi.';
            }
            if ($hitungPanjang($baris['warna']) > 50) {
                $errors[] = 'Baris varian ke-' . $nomorBaris . ': nama warna maksimal 50 karakter.';
            }
            if ($hitungPanjang($baris['ukuran']) > 20) {
                $errors[] = 'Baris varian ke-' . $nomorBaris . ': ukuran maksimal 20 karakter.';
            }

            if ($baris['warna'] !== '' && $baris['ukuran'] !== '') {
                $kunci = $kunciVarian($baris['warna'], $baris['ukuran']);
                if (isset($kunciTerpakai[$kunci])) {
                    $errors[] = 'Varian ' . $baris['warna'] . ' ukuran ' . $baris['ukuran'] . ' dimasukkan lebih dari sekali.';
                } else {
                    $kunciTerpakai[$kunci] = true;
                }
            }
        }
        $formVarian = $barisVarian;
    }

    // Validasi upload gambar (opsional)
    $fileGambar = $_FILES['gambar'] ?? null;
    $fileBaruAkanDiunggah = false;
    $extGambar = '';

    if ($fileGambar !== null) {
        if (!is_array($fileGambar) || !isset($fileGambar['error']) || is_array($fileGambar['error'])) {
            $errors[] = 'File gambar tidak valid.';
        } elseif ((int) $fileGambar['error'] !== UPLOAD_ERR_NO_FILE) {
            $kodeError = (int) $fileGambar['error'];

            if ($kodeError === UPLOAD_ERR_INI_SIZE || $kodeError === UPLOAD_ERR_FORM_SIZE) {
                $errors[] = 'Ukuran gambar terlalu besar. Maksimal 2 MB.';
            } elseif ($kodeError !== UPLOAD_ERR_OK) {
                $errors[] = 'Gambar gagal diunggah. Silakan coba lagi.';
            } elseif (!isset($fileGambar['tmp_name'], $fileGambar['size'])
                || !is_string($fileGambar['tmp_name'])
                || !is_uploaded_file($fileGambar['tmp_name'])) {
                $errors[] = 'File gambar tidak valid.';
            } elseif ((int) $fileGambar['size'] > 2 * 1024 * 1024) {
                $errors[] = 'Ukuran gambar terlalu besar. Maksimal 2 MB.';
            } elseif ((int) $fileGambar['size'] <= 0) {
                $errors[] = 'File gambar kosong.';
            } else {
                $finfo = finfo_open(FILEINFO_MIME_TYPE);
                $mime = $finfo ? finfo_file($finfo, $fileGambar['tmp_name']) : '';
                if ($finfo) {
                    finfo_close($finfo);
                }

                $petaMime = [
                    'image/jpeg' => 'jpg',
                    'image/png'  => 'png',
                    'image/webp' => 'webp',
                ];

                if (!isset($petaMime[$mime])) {
                    $errors[] = 'Format gambar harus JPG, PNG, atau WebP.';
                } elseif (@getimagesize($fileGambar['tmp_name']) === false) {
                    $errors[] = 'File gambar tidak valid.';
                } else {
                    $fileBaruAkanDiunggah = true;
                    $extGambar = $petaMime[$mime];
                }
            }
        }
    }

    // Simpan gambar dan data produk jika tidak ada kesalahan validasi
    if (!$errors) {
        $fileFisikBaru = null;
        $pathGambarBaru = null;

        if ($fileBaruAkanDiunggah) {
            $dirUpload = __DIR__ . '/../uploads/products';
            if (!is_dir($dirUpload)) {
                @mkdir($dirUpload, 0755, true);
            }

            $namaFileBaru = date('Ymd') . '-' . bin2hex(random_bytes(8)) . '.' . $extGambar;
            $tujuan = $dirUpload . '/' . $namaFileBaru;

            if (is_dir($dirUpload) && is_writable($dirUpload)
                && move_uploaded_file($fileGambar['tmp_name'], $tujuan)) {
                $fileFisikBaru = $tujuan;
                $pathGambarBaru = 'uploads/products/' . $namaFileBaru;
            } else {
                $errors[] = 'Gambar gagal disimpan. Periksa izin folder uploads/products lalu coba lagi.';
            }
        }

        if (!$errors) {
            $gambarFinal = $pathGambarBaru ?? ($modeUbah ? $produkLama['gambar'] : 'assets/img/products/placeholder.svg');

            try {
                $pdo->beginTransaction();

                if ($modeUbah) {
                    $stmt = $pdo->prepare(
                        'UPDATE products
                         SET nama_produk = ?, kategori = ?, deskripsi = ?, harga = ?, gambar = ?
                         WHERE id_product = ?'
                    );
                    $stmt->execute([
                        $form['nama_produk'],
                        $form['kategori'],
                        $form['deskripsi'],
                        (int) $hargaValid,
                        $gambarFinal,
                        $idProduk,
                    ]);
                } else {
                    $stmt = $pdo->prepare(
                        'INSERT INTO products (nama_produk, kategori, deskripsi, harga, gambar)
                         VALUES (?, ?, ?, ?, ?)'
                    );
                    $stmt->execute([
                        $form['nama_produk'],
                        $form['kategori'],
                        $form['deskripsi'],
                        (int) $hargaValid,
                        $gambarFinal,
                    ]);
                    $idProduk = (int) $pdo->lastInsertId();
                }

                // Peta varian lama berdasarkan kunci warna|ukuran.
                $petaVarianLama = [];
                foreach ($varianLama as $varian) {
                    $petaVarianLama[$kunciVarian($varian['warna'], $varian['ukuran'])] = $varian;
                }

                $idDipertahankan = [];
                $stmtUpdateVarian = $pdo->prepare(
                    'UPDATE product_variants SET warna = ?, ukuran = ? WHERE id_variant = ? AND id_product = ?'
                );
                $stmtInsertVarian = $pdo->prepare(
                    'INSERT INTO product_variants (id_product, warna, ukuran) VALUES (?, ?, ?)'
                );
                $stmtInsertInventory = $pdo->prepare(
                    'INSERT INTO inventory (id_variant, id_store, jumlah_stok) VALUES (?, ?, 0)'
                );

                foreach ($barisVarian as $baris) {
                    $kunci = $kunciVarian($baris['warna'], $baris['ukuran']);

                    if (isset($petaVarianLama[$kunci])) {
                        // Varian sudah ada: stoknya dipertahankan.
                        $varianLamaIni = $petaVarianLama[$kunci];
                        $idVarian = (int) $varianLamaIni['id_variant'];
                        $idDipertahankan[$idVarian] = true;

                        if ($varianLamaIni['warna'] !== $baris['warna'] || $varianLamaIni['ukuran'] !== $baris['ukuran']) {
                            $stmtUpdateVarian->execute([$baris['warna'], $baris['ukuran'], $idVarian, $idProduk]);
                        }
                    } else {
                        // Varian baru: buat stok 0 untuk setiap toko.
                        $stmtInsertVarian->execute([$idProduk, $baris['warna'], $baris['ukuran']]);
                        $idVarianBaru = (int) $pdo->lastInsertId();
                        foreach ($semuaIdToko as $idToko) {
                            $stmtInsertInventory->execute([$idVarianBaru, $idToko]);
                        }
                    }
                }

                // Hapus varian lama yang tidak lagi ada di daftar (stoknya ikut terhapus via cascade).
                if ($modeUbah) {
                    $stmtHapusVarian = $pdo->prepare(
                        'DELETE FROM product_variants WHERE id_variant = ? AND id_product = ?'
                    );
                    foreach ($varianLama as $varian) {
                        $idVarianLama = (int) $varian['id_variant'];
                        if (!isset($idDipertahankan[$idVarianLama])) {
                            $stmtHapusVarian->execute([$idVarianLama, $idProduk]);
                        }
                    }
                }

                $pdo->commit();

                // Hapus file gambar unggahan lama setelah update berhasil.
                if ($modeUbah && $fileFisikBaru !== null) {
                    $gambarLama = str_replace('\\', '/', (string) $produkLama['gambar']);
                    if (strpos($gambarLama, 'uploads/products/') === 0) {
                        $pathGambarLama = __DIR__ . '/../' . $gambarLama;
                        if (is_file($pathGambarLama) && realpath($pathGambarLama) !== realpath($fileFisikBaru)) {
                            @unlink($pathGambarLama);
                        }
                    }
                }

                set_flash('success', $modeUbah ? 'Produk berhasil diperbarui.' : 'Produk berhasil ditambahkan.');
                header('Location: produk.php');
                exit;
            } catch (Throwable $e) {
                if ($pdo->inTransaction()) {
                    $pdo->rollBack();
                }
                if ($fileFisikBaru !== null && is_file($fileFisikBaru)) {
                    @unlink($fileFisikBaru);
                }
                error_log('Gagal menyimpan produk: ' . $e->getMessage());
                $errors[] = 'Produk gagal disimpan karena kesalahan database. Silakan coba lagi.';
            }
        }
    }
}

// ---------------------------------------------------------------------------
// 4. Tampilkan halaman
// ---------------------------------------------------------------------------
$pageTitle = $modeUbah ? 'Ubah Produk' : 'Tambah Produk';
$rootPrefix = '../';
$activeNav = '';
$pageScripts = ['assets/js/admin-produk.js'];
require __DIR__ . '/../includes/header.php';

$halamanAdmin = 'produk';
require __DIR__ . '/_nav.php';

$gambarPratinjau = gambar_produk(
    $modeUbah ? $produkLama['gambar'] : 'assets/img/products/placeholder.svg',
    $rootPrefix
);
?>

<section class="admin-section">
    <div class="container">
        <div class="admin-heading">
            <div>
                <h1 class="admin-title"><?= $modeUbah ? 'Ubah Produk' : 'Tambah Produk' ?></h1>
                <p class="admin-subtitle">
                    <?= $modeUbah
                        ? 'Perbarui informasi produk, varian, atau gambar produk.'
                        : 'Lengkapi informasi produk, varian warna dan ukuran, serta gambar.' ?>
                </p>
            </div>
            <a class="btn btn-outline-hm" href="produk.php">Kembali ke Daftar</a>
        </div>

        <?php if ($errors): ?>
            <div class="alert alert-danger admin-alert" role="alert">
                <p class="fw-semibold mb-1">Periksa kembali isian berikut:</p>
                <ul class="mb-0 ps-3">
                    <?php foreach ($errors as $pesanError): ?>
                        <li><?= e($pesanError) ?></li>
                    <?php endforeach; ?>
                </ul>
            </div>
        <?php endif; ?>

        <form method="post" action="produk_form.php" enctype="multipart/form-data" class="admin-form">
            <?= csrf_field() ?>
            <input type="hidden" name="id_product" value="<?= (int) $idProduk ?>">

            <div class="row g-4">
                <div class="col-lg-8">
                    <div class="admin-panel h-100">
                        <div class="admin-panel-header">
                            <div>
                                <h2 class="admin-panel-title">Informasi Produk</h2>
                            </div>
                        </div>
                        <div class="admin-panel-body">
                            <div class="mb-3">
                                <label for="nama_produk" class="form-label">Nama Produk</label>
                                <input type="text" class="form-control" id="nama_produk" name="nama_produk"
                                       value="<?= e($form['nama_produk']) ?>" maxlength="120"
                                       placeholder="Contoh: Kemeja Oxford Lengan Panjang" required>
                            </div>

                            <div class="row g-3 mb-3">
                                <div class="col-md-6">
                                    <label for="kategori" class="form-label">Kategori</label>
                                    <select class="form-select" id="kategori" name="kategori" required>
                                        <option value="">Pilih Kategori</option>
                                        <?php foreach (KATEGORI_PRODUK as $kategoriOpsi): ?>
                                            <option value="<?= e($kategoriOpsi) ?>"<?= $form['kategori'] === $kategoriOpsi ? ' selected' : '' ?>>
                                                <?= e($kategoriOpsi) ?>
                                            </option>
                                        <?php endforeach; ?>
                                    </select>
                                </div>

                                <div class="col-md-6">
                                    <label for="harga" class="form-label">Harga (Rupiah)</label>
                                    <input type="number" class="form-control" id="harga" name="harga"
                                           value="<?= e($form['harga']) ?>" min="0" max="1000000000" step="1"
                                           inputmode="numeric" placeholder="Contoh: 189000" required>
                                    <div class="form-text">Masukkan angka tanpa titik, contoh: 189000.</div>
                                </div>
                            </div>

                            <div>
                                <label for="deskripsi" class="form-label">Deskripsi</label>
                                <textarea class="form-control" id="deskripsi" name="deskripsi" rows="5"
                                          maxlength="2000" placeholder="Jelaskan bahan, potongan, dan kegunaan produk."
                                          required><?= e($form['deskripsi']) ?></textarea>
                                <div class="form-text">Maksimal 2000 karakter.</div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="col-lg-4">
                    <div class="admin-panel h-100">
                        <div class="admin-panel-header">
                            <div>
                                <h2 class="admin-panel-title">Gambar Produk</h2>
                            </div>
                        </div>
                        <div class="admin-panel-body">
                            <div class="gambar-preview-wrap">
                                <img class="gambar-preview" src="<?= e($gambarPratinjau) ?>"
                                     alt="Pratinjau gambar produk" width="180" height="225">
                            </div>

                            <div class="file-picker">
                                <input type="file" class="file-picker-input" id="gambar" name="gambar"
                                       accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                                       aria-describedby="bantuanGambar">
                                <label for="gambar" class="btn btn-outline-hm file-picker-btn">Pilih Gambar</label>
                            </div>
                            <p class="file-picker-name" id="namaFileGambar" aria-live="polite">Belum ada file dipilih</p>
                            <div class="form-text" id="bantuanGambar">
                                Opsional. Format JPG, PNG, atau WebP, maksimal 2 MB.
                                <?= $modeUbah
                                    ? 'Kosongkan jika tidak ingin mengganti gambar.'
                                    : 'Jika tidak diunggah, gambar placeholder akan dipakai.' ?>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="col-12">
                    <div class="admin-panel">
                        <div class="admin-panel-header">
                            <div>
                                <h2 class="admin-panel-title">Varian Warna &amp; Ukuran</h2>
                                <p class="admin-panel-hint">
                                    Tambahkan kombinasi warna dan ukuran. Contoh: Putih + M, Putih + L.
                                    <?= $modeUbah
                                        ? 'Varian yang sudah ada akan mempertahankan stoknya. Varian baru memiliki stok 0 di semua toko.'
                                        : 'Setiap varian baru memiliki stok 0 di semua toko dan dapat diatur di menu Kelola Stok.' ?>
                                </p>
                            </div>
                        </div>
                        <div class="admin-panel-body">
                            <div class="varian-head" aria-hidden="true">
                                <span>Warna</span>
                                <span>Ukuran</span>
                                <span></span>
                            </div>

                            <div id="daftarVarian">
                                <?php foreach ($formVarian as $baris): ?>
                                    <div class="varian-row">
                                        <input type="text" class="form-control" name="varian_warna[]"
                                               value="<?= e($baris['warna']) ?>" maxlength="50"
                                               placeholder="Contoh: Putih" aria-label="Warna varian" required>
                                        <input type="text" class="form-control" name="varian_ukuran[]"
                                               value="<?= e($baris['ukuran']) ?>" maxlength="20"
                                               placeholder="Contoh: M" aria-label="Ukuran varian" required>
                                        <button type="button" class="btn btn-outline-hm btn-hapus-varian"
                                                aria-label="Hapus baris varian" title="Hapus varian">
                                            <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                                                <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0z"/>
                                                <path d="M14.5 3a.5.5 0 0 1-.5.5h-1.5v9.5a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 3.5 13V3.5H2a.5.5 0 0 1 0-1h3.5V2A1.5 1.5 0 0 1 7 1h2a1.5 1.5 0 0 1 1.5 1.5v.5H14a.5.5 0 0 1 .5.5M5 3.5h6V2a.5.5 0 0 0-.5-.5h-2A.5.5 0 0 0 8 2zm-1.5 0v9.5a.5.5 0 0 0 .5.5h6a.5.5 0 0 0 .5-.5V3.5z"/>
                                            </svg>
                                        </button>
                                    </div>
                                <?php endforeach; ?>
                            </div>

                            <button type="button" class="btn btn-outline-hm mt-2" id="tambahVarian">
                                <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                                    <path d="M8 2a.5.5 0 0 1 .5.5v5h5a.5.5 0 0 1 0 1h-5v5a.5.5 0 0 1-1 0v-5h-5a.5.5 0 0 1 0-1h5v-5A.5.5 0 0 1 8 2"/>
                                </svg>
                                Tambah Varian
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div class="form-actions">
                <a class="btn btn-outline-hm" href="produk.php">Batal</a>
                <button type="submit" class="btn btn-hm">
                    <?= $modeUbah ? 'Simpan Perubahan' : 'Simpan Produk' ?>
                </button>
            </div>
        </form>
    </div>
</section>

<template id="templateVarian">
    <div class="varian-row">
        <input type="text" class="form-control" name="varian_warna[]" maxlength="50"
               placeholder="Contoh: Putih" aria-label="Warna varian" required>
        <input type="text" class="form-control" name="varian_ukuran[]" maxlength="20"
               placeholder="Contoh: M" aria-label="Ukuran varian" required>
        <button type="button" class="btn btn-outline-hm btn-hapus-varian" aria-label="Hapus baris varian" title="Hapus varian">
            <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0z"/>
                <path d="M14.5 3a.5.5 0 0 1-.5.5h-1.5v9.5a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 3.5 13V3.5H2a.5.5 0 0 1 0-1h3.5V2A1.5 1.5 0 0 1 7 1h2a1.5 1.5 0 0 1 1.5 1.5v.5H14a.5.5 0 0 1 .5.5M5 3.5h6V2a.5.5 0 0 0-.5-.5h-2A.5.5 0 0 0 8 2zm-1.5 0v9.5a.5.5 0 0 0 .5.5h6a.5.5 0 0 0 .5-.5V3.5z"/>
            </svg>
        </button>
    </div>
</template>

<?php require __DIR__ . '/../includes/footer.php'; ?>
