<?php
/**
 * Dashboard admin: jumlah produk, total stok, dan daftar produk dengan stok menipis.
 */
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth.php';

wajib_login_admin();

// Jumlah produk
$stmt = $pdo->prepare('SELECT COUNT(*) FROM products');
$stmt->execute();
$jumlahProduk = (int) $stmt->fetchColumn();

// Total stok seluruh varian di semua toko
$stmt = $pdo->prepare('SELECT COALESCE(SUM(jumlah_stok), 0) FROM inventory');
$stmt->execute();
$totalStok = (int) $stmt->fetchColumn();

// Produk dengan total stok seluruh toko <= BATAS_TOTAL_STOK_MENIPIS
$stmt = $pdo->prepare(
    'SELECT p.id_product, p.nama_produk, p.kategori,
            COALESCE(SUM(i.jumlah_stok), 0) AS total_stok,
            COALESCE(SUM(CASE WHEN i.jumlah_stok = 0 THEN 1 ELSE 0 END), 0) AS lokasi_habis,
            COALESCE(SUM(CASE WHEN i.jumlah_stok BETWEEN 1 AND 5 THEN 1 ELSE 0 END), 0) AS lokasi_terbatas
     FROM products p
     LEFT JOIN product_variants v ON v.id_product = p.id_product
     LEFT JOIN inventory i ON i.id_variant = v.id_variant
     GROUP BY p.id_product, p.nama_produk, p.kategori
     HAVING COALESCE(SUM(i.jumlah_stok), 0) <= ?
     ORDER BY total_stok ASC, p.nama_produk ASC'
);
$stmt->execute([BATAS_TOTAL_STOK_MENIPIS]);
$stokMenipis = $stmt->fetchAll();

$pageTitle = 'Dashboard Admin';
$rootPrefix = '../';
$activeNav = '';
require __DIR__ . '/../includes/header.php';

$halamanAdmin = 'dashboard';
require __DIR__ . '/_nav.php';
?>

<section class="admin-section">
    <div class="container">
        <div class="admin-heading">
            <div>
                <h1 class="admin-title">Dashboard</h1>
                <p class="admin-subtitle">Ringkasan produk dan stok di semua toko.</p>
            </div>
        </div>

        <?php require __DIR__ . '/_flash.php'; ?>

        <div class="row g-4 mb-4">
            <div class="col-md-6">
                <div class="stat-card">
                    <span class="stat-icon" aria-hidden="true">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M8.186 1.113a.5.5 0 0 0-.372 0L1.846 3.5 8 5.961 14.154 3.5zM15 4.239l-6.5 2.6v7.922l6.5-2.6V4.24zM7.5 14.762V6.838L1 4.239v7.923zM7.443.184a1.5 1.5 0 0 1 1.114 0l7.129 2.852A.5.5 0 0 1 16 3.5v8.662a1 1 0 0 1-.629.928l-7.185 2.874a.5.5 0 0 1-.372 0L.63 13.09a1 1 0 0 1-.63-.928V3.5a.5.5 0 0 1 .314-.464z"/>
                        </svg>
                    </span>
                    <div>
                        <div class="stat-label">Jumlah Produk</div>
                        <div class="stat-value"><?= e(format_angka($jumlahProduk)) ?></div>
                        <div class="stat-caption">Produk yang tersedia di katalog</div>
                    </div>
                </div>
            </div>

            <div class="col-md-6">
                <div class="stat-card">
                    <span class="stat-icon" aria-hidden="true">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M8 1.6 1.6 4.8 8 8l6.4-3.2L8 1.6Z" fill="currentColor" stroke="none"/>
                            <path d="M1.6 8 8 11.2 14.4 8"/>
                            <path d="M1.6 11.2 8 14.4l6.4-3.2"/>
                        </svg>
                    </span>
                    <div>
                        <div class="stat-label">Total Stok</div>
                        <div class="stat-value"><?= e(format_angka($totalStok)) ?></div>
                        <div class="stat-caption">Seluruh varian di semua toko</div>
                    </div>
                </div>
            </div>
        </div>

        <div class="admin-panel">
            <div class="admin-panel-header">
                <div>
                    <h2 class="admin-panel-title">Daftar Produk dengan Stok Menipis</h2>
                    <p class="admin-panel-hint">
                        Produk dengan total stok seluruh toko paling banyak <?= (int) BATAS_TOTAL_STOK_MENIPIS ?> unit.
                    </p>
                </div>
            </div>

            <?php if (!$stokMenipis): ?>
                <div class="empty-inline">
                    <p class="mb-0">Tidak ada produk dengan stok menipis saat ini.</p>
                </div>
            <?php else: ?>
                <p class="table-scroll-hint d-md-none">Geser tabel ke samping untuk melihat kolom lainnya.</p>
                <div class="table-responsive" tabindex="0" role="region" aria-label="Tabel produk dengan stok menipis">
                    <table class="table table-admin table-menipis align-middle">
                        <thead>
                            <tr>
                                <th scope="col">Produk</th>
                                <th scope="col">Kategori</th>
                                <th scope="col" class="text-end">Total Stok</th>
                                <th scope="col">Keterangan</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php foreach ($stokMenipis as $produk): ?>
                                <?php $total = (int) $produk['total_stok']; ?>
                                <tr>
                                    <td class="fw-semibold"><?= e($produk['nama_produk']) ?></td>
                                    <td><?= e($produk['kategori']) ?></td>
                                    <td class="text-end fw-bold"><?= e(format_angka($total)) ?></td>
                                    <td>
                                        <span class="status-badge <?= $total <= 0 ? 'status-habis' : 'status-terbatas' ?>">
                                            <?= $total <= 0 ? 'Habis' : 'Stok Menipis' ?>
                                        </span>
                                        <div class="cell-note">
                                            <?= (int) $produk['lokasi_habis'] ?> lokasi habis,
                                            <?= (int) $produk['lokasi_terbatas'] ?> lokasi terbatas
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
