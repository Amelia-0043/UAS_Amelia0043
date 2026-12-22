<?php
/**
 * Menu navigasi khusus halaman admin (tampil di bawah navbar utama).
 * Variabel $halamanAdmin diisi oleh halaman pemanggil:
 * 'dashboard', 'produk', atau 'stok'.
 */
$halamanAdmin = $halamanAdmin ?? '';
$menuAdmin = [
    'dashboard' => ['label' => 'Dashboard', 'href' => 'index.php'],
    'produk'    => ['label' => 'Kelola Produk', 'href' => 'produk.php'],
    'stok'      => ['label' => 'Kelola Stok', 'href' => 'stok.php'],
];
?>
<nav class="admin-subnav" aria-label="Menu admin">
    <div class="container">
        <div class="admin-subnav-inner">
            <div class="admin-tabs">
                <?php foreach ($menuAdmin as $kunci => $menu): ?>
                    <a class="admin-tab<?= $halamanAdmin === $kunci ? ' active' : '' ?>"
                       href="<?= e($menu['href']) ?>"
                       <?= $halamanAdmin === $kunci ? 'aria-current="page"' : '' ?>>
                        <?= e($menu['label']) ?>
                    </a>
                <?php endforeach; ?>
            </div>

            <form method="post" action="logout.php" class="m-0">
                <?= csrf_field() ?>
                <button type="submit" class="btn btn-outline-hm btn-keluar">
                    <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                        <path fill-rule="evenodd" d="M10 12.5a.5.5 0 0 1-.5.5h-8a.5.5 0 0 1-.5-.5v-9a.5.5 0 0 1 .5-.5h8a.5.5 0 0 1 .5.5v2a.5.5 0 0 0 1 0v-2A1.5 1.5 0 0 0 9.5 2h-8A1.5 1.5 0 0 0 0 3.5v9A1.5 1.5 0 0 0 1.5 14h8a1.5 1.5 0 0 0 1.5-1.5v-2a.5.5 0 0 0-1 0z"/>
                        <path fill-rule="evenodd" d="M15.854 8.354a.5.5 0 0 0 0-.708l-3-3a.5.5 0 0 0-.708.708L14.293 7.5H5.5a.5.5 0 0 0 0 1h8.793l-2.147 2.146a.5.5 0 0 0 .708.708z"/>
                    </svg>
                    Keluar
                </button>
            </form>
        </div>
    </div>
</nav>
