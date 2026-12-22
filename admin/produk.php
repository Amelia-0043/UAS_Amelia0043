<?php
/**
 * Kelola Produk: daftar semua produk beserta aksi tambah, ubah, dan hapus.
 */
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth.php';

wajib_login_admin();

$stmt = $pdo->prepare(
    'SELECT p.id_product, p.nama_produk, p.kategori, p.harga, p.gambar,
            COUNT(DISTINCT v.id_variant) AS jumlah_varian,
            COALESCE(SUM(i.jumlah_stok), 0) AS total_stok
     FROM products p
     LEFT JOIN product_variants v ON v.id_product = p.id_product
     LEFT JOIN inventory i ON i.id_variant = v.id_variant
     GROUP BY p.id_product, p.nama_produk, p.kategori, p.harga, p.gambar
     ORDER BY p.id_product DESC'
);
$stmt->execute();
$daftarProduk = $stmt->fetchAll();

$pageTitle = 'Kelola Produk';
$rootPrefix = '../';
$activeNav = '';
require __DIR__ . '/../includes/header.php';

$halamanAdmin = 'produk';
require __DIR__ . '/_nav.php';
?>

<section class="admin-section">
    <div class="container">
        <div class="admin-heading">
            <div>
                <h1 class="admin-title">Kelola Produk</h1>
                <p class="admin-subtitle">Tambah, ubah, atau hapus produk beserta varian warna dan ukurannya.</p>
            </div>
            <a class="btn btn-hm" href="produk_form.php">
                <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                    <path d="M8 2a.5.5 0 0 1 .5.5v5h5a.5.5 0 0 1 0 1h-5v5a.5.5 0 0 1-1 0v-5h-5a.5.5 0 0 1 0-1h5v-5A.5.5 0 0 1 8 2"/>
                </svg>
                Tambah Produk
            </a>
        </div>

        <?php require __DIR__ . '/_flash.php'; ?>

        <div class="admin-panel">
            <?php if (!$daftarProduk): ?>
                <div class="empty-inline">
                    <p class="mb-0">Belum ada produk. Klik tombol Tambah Produk untuk mulai menambahkan.</p>
                </div>
            <?php else: ?>
                <p class="table-scroll-hint d-md-none">Geser tabel ke samping untuk melihat kolom lainnya.</p>
                <div class="table-responsive" tabindex="0" role="region" aria-label="Tabel daftar produk">
                    <table class="table table-admin align-middle">
                        <thead>
                            <tr>
                                <th scope="col">Produk</th>
                                <th scope="col">Kategori</th>
                                <th scope="col" class="text-end">Harga</th>
                                <th scope="col" class="text-end">Varian</th>
                                <th scope="col" class="text-end">Total Stok</th>
                                <th scope="col" class="text-end">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php foreach ($daftarProduk as $produk): ?>
                                <?php
                                $idProduk = (int) $produk['id_product'];
                                $namaProduk = $produk['nama_produk'];
                                ?>
                                <tr>
                                    <td>
                                        <div class="product-cell">
                                            <img class="admin-thumb" src="<?= e(gambar_produk($produk['gambar'], $rootPrefix)) ?>"
                                                 alt="Gambar <?= e($namaProduk) ?>" width="56" height="70" loading="lazy">
                                            <div>
                                                <div class="fw-semibold"><?= e($namaProduk) ?></div>
                                                <div class="cell-note">ID Produk: <?= $idProduk ?></div>
                                            </div>
                                        </div>
                                    </td>
                                    <td><?= e($produk['kategori']) ?></td>
                                    <td class="text-end text-nowrap"><?= e(format_rupiah((int) $produk['harga'])) ?></td>
                                    <td class="text-end"><?= (int) $produk['jumlah_varian'] ?></td>
                                    <td class="text-end fw-semibold"><?= e(format_angka((int) $produk['total_stok'])) ?></td>
                                    <td>
                                        <div class="table-actions">
                                            <a class="btn btn-outline-hm btn-aksi" href="produk_form.php?id=<?= $idProduk ?>">Ubah</a>
                                            <form method="post" action="produk_hapus.php" class="m-0"
                                                  onsubmit="return confirm('Hapus produk ini beserta semua varian dan stoknya? Tindakan ini tidak dapat dibatalkan.');">
                                                <?= csrf_field() ?>
                                                <input type="hidden" name="id_product" value="<?= $idProduk ?>">
                                                <button type="submit" class="btn btn-outline-hm btn-aksi btn-hapus">Hapus</button>
                                            </form>
                                        </div>
                                    </td>
                                </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
            <?php endif; ?>
        </div>
    </div>
</section>

<?php require __DIR__ . '/../includes/footer.php'; ?>
