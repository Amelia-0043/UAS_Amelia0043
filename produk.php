<?php
/**
 * Halaman Detail Produk.
 * Menampilkan info produk, pilihan varian, dan pengecekan stok per toko.
 */
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/includes/auth.php';

// ---------------------------------------------------------------------------
// 1. Validasi id produk dari URL
// ---------------------------------------------------------------------------
$idMentah = (string) ($_GET['id'] ?? '');
$idProduk = ctype_digit($idMentah) ? (int) $idMentah : 0;

$produk = null;
if ($idProduk > 0) {
    $stmt = $pdo->prepare(
        'SELECT id_product, nama_produk, kategori, deskripsi, harga, gambar
         FROM products
         WHERE id_product = ?'
    );
    $stmt->execute([$idProduk]);
    $produk = $stmt->fetch();
}

// Jika produk tidak ada, tampilkan halaman 404 yang ramah.
if (!$produk) {
    http_response_code(404);
    $pageTitle = 'Produk Tidak Ditemukan';
    $rootPrefix = '';
    $activeNav = 'katalog';
    require __DIR__ . '/includes/header.php';
    ?>
    <section class="detail-section">
        <div class="container">
            <div class="empty-state empty-state-narrow">
                <span class="empty-state-icon" aria-hidden="true">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor">
                        <path d="M8 1a2.5 2.5 0 0 1 2.5 2.5v1.5h1A1.5 1.5 0 0 1 13 6.5v6A1.5 1.5 0 0 1 11.5 14h-7A1.5 1.5 0 0 1 3 12.5v-6A1.5 1.5 0 0 1 4.5 5h1V3.5A2.5 2.5 0 0 1 8 1m0 1a1.5 1.5 0 0 0-1.5 1.5V5h3V3.5A1.5 1.5 0 0 0 8 2m.5 6.25a.5.5 0 0 0-1 0v1.5a.5.5 0 0 0 1 0z"/>
                    </svg>
                </span>
                <h1>Produk tidak ditemukan</h1>
                <p>Produk yang Anda cari tidak tersedia atau tautannya sudah tidak berlaku. Silakan kembali ke katalog untuk melihat produk lain.</p>
                <a class="btn btn-hm" href="index.php">Kembali ke Katalog</a>
            </div>
        </div>
    </section>
    <?php
    require __DIR__ . '/includes/footer.php';
    exit;
}

// ---------------------------------------------------------------------------
// 2. Ambil varian produk dan daftar toko
// ---------------------------------------------------------------------------
$stmt = $pdo->prepare(
    'SELECT id_variant, warna, ukuran
     FROM product_variants
     WHERE id_product = ?
     ORDER BY id_variant'
);
$stmt->execute([$idProduk]);
$daftarVarian = $stmt->fetchAll();

$stmt = $pdo->prepare('SELECT id_store, nama_toko, lokasi FROM stores ORDER BY id_store');
$stmt->execute();
$daftarToko = $stmt->fetchAll();

$daftarWarna = array_values(array_unique(array_column($daftarVarian, 'warna')));
$daftarUkuran = urutkan_ukuran(array_column($daftarVarian, 'ukuran'));

$varianUntukJs = array_map(static function (array $varian): array {
    return [
        'id_variant' => (int) $varian['id_variant'],
        'warna'      => $varian['warna'],
        'ukuran'     => $varian['ukuran'],
    ];
}, $daftarVarian);

$pageTitle = $produk['nama_produk'];
$rootPrefix = '';
$activeNav = 'katalog';
$pageScripts = ($daftarVarian && $daftarToko)
    ? ['assets/js/produk.js', 'assets/js/rekomendasi.js']
    : ['assets/js/rekomendasi.js'];
require __DIR__ . '/includes/header.php';
?>

<section class="detail-section">
    <div class="container">
        <nav aria-label="Breadcrumb">
            <ol class="breadcrumb breadcrumb-hm">
                <li class="breadcrumb-item"><a href="index.php">Katalog</a></li>
                <li class="breadcrumb-item active" aria-current="page"><?= e($produk['nama_produk']) ?></li>
            </ol>
        </nav>

        <div class="row g-4 g-lg-5 align-items-start">
            <div class="col-md-6">
                <div class="product-gallery">
                    <img src="<?= e(gambar_produk($produk['gambar'], $rootPrefix)) ?>"
                         alt="Gambar produk <?= e($produk['nama_produk']) ?>"
                         width="600" height="750">
                </div>
            </div>

            <div class="col-md-6">
                <div class="detail-info">
                    <div class="detail-category"><?= e($produk['kategori']) ?></div>
                    <h1 class="detail-title"><?= e($produk['nama_produk']) ?></h1>
                    <div class="detail-price"><?= e(format_rupiah((int) $produk['harga'])) ?></div>
                    <p class="detail-description"><?= nl2br(e($produk['deskripsi'])) ?></p>

                    <section class="stock-panel" id="cekStok" data-api="api/stok.php" aria-labelledby="judulCekStok">
                        <h2 class="stock-panel-title" id="judulCekStok">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                                <path d="M8 16s6-5.686 6-10A6 6 0 0 0 2 6c0 4.314 6 10 6 10m0-7a3 3 0 1 1 0-6 3 3 0 0 1 0 6"/>
                            </svg>
                            Cek Stok
                        </h2>
                        <p class="stock-panel-hint" id="petunjukStok">Pilih warna, ukuran, dan toko untuk melihat ketersediaan stok.</p>

                        <?php if (!$daftarVarian || !$daftarToko): ?>
                            <div class="stock-result">
                                <p class="stock-placeholder mb-0">Stok produk ini belum tersedia untuk dicek.</p>
                            </div>
                        <?php else: ?>
                            <div class="row g-3">
                                <div class="col-6">
                                    <label for="pilihWarna" class="form-label">Warna</label>
                                    <select class="form-select" id="pilihWarna" aria-describedby="petunjukStok">
                                        <?php foreach ($daftarWarna as $warna): ?>
                                            <option value="<?= e($warna) ?>"><?= e($warna) ?></option>
                                        <?php endforeach; ?>
                                    </select>
                                </div>

                                <div class="col-6">
                                    <label for="pilihUkuran" class="form-label">Ukuran</label>
                                    <select class="form-select" id="pilihUkuran" aria-describedby="petunjukStok">
                                        <?php foreach ($daftarUkuran as $ukuran): ?>
                                            <option value="<?= e($ukuran) ?>"><?= e($ukuran) ?></option>
                                        <?php endforeach; ?>
                                    </select>
                                </div>

                                <div class="col-12">
                                    <label for="pilihToko" class="form-label">Toko</label>
                                    <select class="form-select" id="pilihToko" aria-describedby="petunjukStok">
                                        <?php foreach ($daftarToko as $toko): ?>
                                            <option value="<?= (int) $toko['id_store'] ?>" data-nama="<?= e($toko['nama_toko']) ?>">
                                                <?= e($toko['nama_toko']) ?> - <?= e($toko['lokasi']) ?>
                                            </option>
                                        <?php endforeach; ?>
                                    </select>
                                </div>
                            </div>

                            <div class="stock-result" id="hasilStok" role="status" aria-live="polite" aria-atomic="true">
                                <p class="stock-placeholder mb-0">Pilih warna, ukuran, dan toko untuk melihat jumlah stok.</p>
                            </div>
                        <?php endif; ?>
                    </section>
                </div>
            </div>
        </div>

        <div class="row mt-4 mt-lg-5">
            <div class="col-12">
                <section class="ai-panel" id="rekomendasiAi" aria-labelledby="judulRekomendasi">
                    <div class="ai-header">
                        <span class="ai-icon" aria-hidden="true">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor">
                                <path d="M7.657 6.247c.11-.33.576-.33.686 0l.645 1.937a2.87 2.87 0 0 0 1.829 1.828l1.936.645c.33.11.33.576 0 .686l-1.937.645a2.87 2.87 0 0 0-1.828 1.829l-.645 1.936a.361.361 0 0 1-.686 0l-.645-1.937a2.87 2.87 0 0 0-1.828-1.828l-1.937-.645a.361.361 0 0 1 0-.686l1.937-.645a2.87 2.87 0 0 0 1.828-1.828zM3.794 1.148a.217.217 0 0 1 .412 0l.387 1.162c.173.518.579.924 1.097 1.097l1.162.387a.217.217 0 0 1 0 .412l-1.162.387A1.73 1.73 0 0 0 4.593 5.69l-.387 1.162a.217.217 0 0 1-.412 0L3.407 5.69A1.73 1.73 0 0 0 2.31 4.593l-1.162-.387a.217.217 0 0 1 0-.412l1.162-.387A1.73 1.73 0 0 0 3.407 2.31zM10.863.099a.145.145 0 0 1 .274 0l.258.774c.115.346.386.617.732.732l.774.258a.145.145 0 0 1 0 .274l-.774.258a1.16 1.16 0 0 0-.732.732l-.258.774a.145.145 0 0 1-.274 0l-.258-.774a1.16 1.16 0 0 0-.732-.732L9.1 2.137a.145.145 0 0 1 0-.274l.774-.258c.346-.115.617-.386.732-.732z"/>
                            </svg>
                        </span>
                        <div>
                            <h2 class="ai-title" id="judulRekomendasi">Rekomendasi Outfit AI</h2>
                            <p class="ai-subtitle">
                                Pilih gaya dan tujuan, lalu AI akan memilihkan produk pelengkap yang cocok untuk dipadukan.
                            </p>
                        </div>
                    </div>

                    <form id="formRekomendasi" class="ai-form" method="post" action="api/rekomendasi.php"
                          data-api="api/rekomendasi.php">
                        <?= csrf_field() ?>
                        <input type="hidden" name="id_product" value="<?= (int) $produk['id_product'] ?>">

                        <div class="row g-3 align-items-end">
                            <div class="col-12 col-md-4">
                                <label for="gayaRekomendasi" class="form-label">Gaya</label>
                                <select class="form-select" id="gayaRekomendasi" name="gaya" required>
                                    <option value="" disabled selected>Pilih gaya</option>
                                    <?php foreach (GAYA_REKOMENDASI as $gaya): ?>
                                        <option value="<?= e($gaya) ?>"><?= e($gaya) ?></option>
                                    <?php endforeach; ?>
                                </select>
                            </div>

                            <div class="col-12 col-md-4">
                                <label for="tujuanRekomendasi" class="form-label">Tujuan</label>
                                <select class="form-select" id="tujuanRekomendasi" name="tujuan" required>
                                    <option value="" disabled selected>Pilih tujuan</option>
                                    <?php foreach (TUJUAN_REKOMENDASI as $tujuan): ?>
                                        <option value="<?= e($tujuan) ?>"><?= e($tujuan) ?></option>
                                    <?php endforeach; ?>
                                </select>
                            </div>

                            <div class="col-12 col-md-4">
                                <button type="submit" class="btn btn-hm w-100" id="tombolRekomendasi">Buat Rekomendasi</button>
                            </div>
                        </div>
                    </form>

                    <div class="ai-message" id="statusRekomendasi" role="status" aria-live="polite" hidden></div>

                    <div class="ai-result" id="hasilRekomendasi" hidden>
                        <p class="ai-penjelasan" id="penjelasanRekomendasi"></p>
                        <div class="ai-grid" id="daftarItemRekomendasi"></div>
                    </div>
                </section>
            </div>
        </div>
    </div>
</section>

<?php if ($daftarVarian && $daftarToko): ?>
<script type="application/json" id="dataVarian"><?= json_encode($varianUntukJs, JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_AMP | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE) ?></script>
<?php endif; ?>

<?php require __DIR__ . '/includes/footer.php'; ?>
