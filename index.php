<?php
/**
 * Halaman Katalog Produk (halaman utama customer).
 * Pencarian dan filter memakai metode GET, lalu diproses dengan prepared statement.
 */
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/includes/functions.php';

// ---------------------------------------------------------------------------
// 1. Ambil pilihan filter yang tersedia di database
// ---------------------------------------------------------------------------
$stmt = $pdo->prepare('SELECT DISTINCT warna FROM product_variants ORDER BY warna');
$stmt->execute();
$opsiWarna = array_column($stmt->fetchAll(), 'warna');

$stmt = $pdo->prepare('SELECT DISTINCT ukuran FROM product_variants');
$stmt->execute();
$opsiUkuran = urutkan_ukuran(array_column($stmt->fetchAll(), 'ukuran'));

// Kategori yang ditampilkan di filter hanya kategori yang sedang ada produknya.
$stmt = $pdo->prepare('SELECT DISTINCT kategori FROM products');
$stmt->execute();
$kategoriTersedia = array_column($stmt->fetchAll(), 'kategori');
$opsiKategori = array_values(array_intersect(KATEGORI_PRODUK, $kategoriTersedia));

// ---------------------------------------------------------------------------
// 2. Ambil dan validasi input pencarian / filter
// ---------------------------------------------------------------------------
$q = trim((string) ($_GET['q'] ?? ''));
$q = function_exists('mb_substr') ? mb_substr($q, 0, 100) : substr($q, 0, 100);

$kategori = trim((string) ($_GET['kategori'] ?? ''));
if (!in_array($kategori, $opsiKategori, true)) {
    $kategori = '';
}

$warna = trim((string) ($_GET['warna'] ?? ''));
if (!in_array($warna, $opsiWarna, true)) {
    $warna = '';
}

$ukuran = trim((string) ($_GET['ukuran'] ?? ''));
if (!in_array($ukuran, $opsiUkuran, true)) {
    $ukuran = '';
}

$adaFilter = ($q !== '' || $kategori !== '' || $warna !== '' || $ukuran !== '');

// ---------------------------------------------------------------------------
// 3. Ambil produk sesuai filter
//    Filter warna dan ukuran harus cocok pada varian yang sama.
// ---------------------------------------------------------------------------
$where = [];
$params = [];

if ($q !== '') {
    $where[] = 'p.nama_produk LIKE ?';
    $params[] = '%' . addcslashes($q, '\\%_') . '%';
}
if ($kategori !== '') {
    $where[] = 'p.kategori = ?';
    $params[] = $kategori;
}
if ($warna !== '' || $ukuran !== '') {
    $kondisiVarian = 'v.id_product = p.id_product';
    if ($warna !== '') {
        $kondisiVarian .= ' AND v.warna = ?';
        $params[] = $warna;
    }
    if ($ukuran !== '') {
        $kondisiVarian .= ' AND v.ukuran = ?';
        $params[] = $ukuran;
    }
    $where[] = 'EXISTS (SELECT 1 FROM product_variants v WHERE ' . $kondisiVarian . ')';
}

$sql = 'SELECT p.id_product, p.nama_produk, p.kategori, p.deskripsi, p.harga, p.gambar
        FROM products p';
if ($where) {
    $sql .= ' WHERE ' . implode(' AND ', $where);
}
$sql .= ' ORDER BY p.id_product ASC';

$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$daftarProduk = $stmt->fetchAll();

// ---------------------------------------------------------------------------
// 4. Ambil warna & ukuran untuk kartu produk yang tampil (satu query sekaligus)
// ---------------------------------------------------------------------------
$varianPerProduk = [];
if ($daftarProduk) {
    $idProduk = array_map('intval', array_column($daftarProduk, 'id_product'));
    $placeholders = implode(', ', array_fill(0, count($idProduk), '?'));

    $stmt = $pdo->prepare(
        'SELECT id_product, warna, ukuran
         FROM product_variants
         WHERE id_product IN (' . $placeholders . ')
         ORDER BY id_product, id_variant'
    );
    $stmt->execute($idProduk);

    foreach ($stmt->fetchAll() as $varian) {
        $pid = (int) $varian['id_product'];
        $varianPerProduk[$pid]['warna'][] = $varian['warna'];
        $varianPerProduk[$pid]['ukuran'][] = $varian['ukuran'];
    }
}

$pageTitle = 'Katalog Produk';
$rootPrefix = '';
$activeNav = 'katalog';
require __DIR__ . '/includes/header.php';
?>

<section class="catalog-section">
    <div class="container">
        <h1 class="catalog-title">Katalog Produk</h1>
        <p class="catalog-subtitle">
            Jelajahi koleksi atasan, bawahan, outer, dan tas. Cari berdasarkan nama atau saring sesuai kategori, warna, dan ukuran.
        </p>

        <form class="filter-panel" method="get" action="index.php" role="search" aria-label="Cari dan filter produk">
            <div class="row g-3 align-items-end">
                <div class="col-12 col-lg-4">
                    <label for="cari" class="form-label">Cari nama produk</label>
                    <div class="search-wrap">
                        <svg class="search-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                            <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001q.044.06.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1 1 0 0 0-.115-.1zM12 6.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0"/>
                        </svg>
                        <input type="search" class="form-control" id="cari" name="q" value="<?= e($q) ?>"
                               maxlength="100" placeholder="Contoh: kemeja, chino, tas" autocomplete="off">
                    </div>
                </div>

                <div class="col-6 col-md-3 col-lg-2">
                    <label for="filterKategori" class="form-label">Kategori</label>
                    <select class="form-select" id="filterKategori" name="kategori">
                        <option value="">Semua Kategori</option>
                        <?php foreach ($opsiKategori as $opsi): ?>
                            <option value="<?= e($opsi) ?>"<?= $kategori === $opsi ? ' selected' : '' ?>><?= e($opsi) ?></option>
                        <?php endforeach; ?>
                    </select>
                </div>

                <div class="col-6 col-md-3 col-lg-2">
                    <label for="filterWarna" class="form-label">Warna</label>
                    <select class="form-select" id="filterWarna" name="warna">
                        <option value="">Semua Warna</option>
                        <?php foreach ($opsiWarna as $opsi): ?>
                            <option value="<?= e($opsi) ?>"<?= $warna === $opsi ? ' selected' : '' ?>><?= e($opsi) ?></option>
                        <?php endforeach; ?>
                    </select>
                </div>

                <div class="col-6 col-md-3 col-lg-2">
                    <label for="filterUkuran" class="form-label">Ukuran</label>
                    <select class="form-select" id="filterUkuran" name="ukuran">
                        <option value="">Semua Ukuran</option>
                        <?php foreach ($opsiUkuran as $opsi): ?>
                            <option value="<?= e($opsi) ?>"<?= $ukuran === $opsi ? ' selected' : '' ?>><?= e($opsi) ?></option>
                        <?php endforeach; ?>
                    </select>
                </div>

                <div class="col-12 col-md-3 col-lg-2">
                    <div class="filter-actions">
                        <button type="submit" class="btn btn-hm">Terapkan</button>
                        <a class="btn btn-outline-hm" href="index.php">Reset</a>
                    </div>
                </div>
            </div>
        </form>

        <div class="catalog-toolbar">
            <p class="catalog-count">
                Menampilkan <strong><?= count($daftarProduk) ?></strong> produk<?= $adaFilter ? ' sesuai filter' : '' ?>
            </p>
            <?php if ($daftarProduk): ?>
                <p class="catalog-tip">Klik produk untuk melihat detail dan cek stok.</p>
            <?php endif; ?>
        </div>

        <?php if (!$daftarProduk): ?>
            <div class="empty-state">
                <span class="empty-state-icon" aria-hidden="true">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor">
                        <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001q.044.06.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1 1 0 0 0-.115-.1zM12 6.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0"/>
                    </svg>
                </span>
                <h2>Produk tidak ditemukan</h2>
                <p>
                    <?php if ($adaFilter): ?>
                        Tidak ada produk yang cocok dengan pencarian atau filter Anda. Coba kata kunci lain, longgarkan filter, atau reset pencarian.
                    <?php else: ?>
                        Belum ada produk yang dapat ditampilkan di katalog.
                    <?php endif; ?>
                </p>
                <?php if ($adaFilter): ?>
                    <a class="btn btn-hm" href="index.php">Reset Filter</a>
                <?php endif; ?>
            </div>
        <?php else: ?>
            <div class="row g-4">
                <?php foreach ($daftarProduk as $produk): ?>
                    <?php
                    $idProdukIni = (int) $produk['id_product'];
                    $daftarWarna = array_values(array_unique($varianPerProduk[$idProdukIni]['warna'] ?? []));
                    $daftarUkuran = urutkan_ukuran($varianPerProduk[$idProdukIni]['ukuran'] ?? []);
                    $urlDetail = 'produk.php?id=' . $idProdukIni;
                    ?>
                    <div class="col-12 col-sm-6 col-lg-4 col-xl-3">
                        <article class="product-card">
                            <a class="product-thumb" href="<?= e($urlDetail) ?>" tabindex="-1" aria-hidden="true">
                                <img src="<?= e(gambar_produk($produk['gambar'], $rootPrefix)) ?>" alt=""
                                     width="600" height="750" loading="lazy" decoding="async">
                            </a>

                            <div class="product-body">
                                <div class="product-category"><?= e($produk['kategori']) ?></div>
                                <h2 class="product-name">
                                    <a href="<?= e($urlDetail) ?>"><?= e($produk['nama_produk']) ?></a>
                                </h2>
                                <div class="product-price"><?= e(format_rupiah((int) $produk['harga'])) ?></div>

                                <div class="product-options">
                                    <div class="product-option">
                                        <span class="option-label">Warna</span>
                                        <div class="option-values">
                                            <?php foreach ($daftarWarna as $pilihanWarna): ?>
                                                <span class="color-chip">
                                                    <span class="color-swatch" style="background-color: <?= e(warna_hex($pilihanWarna)) ?>" aria-hidden="true"></span><?= e($pilihanWarna) ?>
                                                </span>
                                            <?php endforeach; ?>
                                        </div>
                                    </div>
                                    <div class="product-option">
                                        <span class="option-label">Ukuran</span>
                                        <div class="option-values">
                                            <?php foreach ($daftarUkuran as $pilihanUkuran): ?>
                                                <span class="size-chip"><?= e($pilihanUkuran) ?></span>
                                            <?php endforeach; ?>
                                        </div>
                                    </div>
                                </div>

                                <a class="btn btn-outline-hm" href="<?= e($urlDetail) ?>">
                                    Lihat Detail
                                    <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                                        <path fill-rule="evenodd" d="M1 8a.5.5 0 0 1 .5-.5h11.793l-3.147-3.146a.5.5 0 0 1 .708-.708l4 4a.5.5 0 0 1 0 .708l-4 4a.5.5 0 0 1-.708-.708L13.293 8.5H1.5A.5.5 0 0 1 1 8"/>
                                    </svg>
                                </a>
                            </div>
                        </article>
                    </div>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>
    </div>
</section>

<?php require __DIR__ . '/includes/footer.php'; ?>
