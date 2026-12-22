<?php
/**
 * Handler hapus produk. Hanya menerima POST dengan CSRF token yang valid.
 * Varian dan stok terkait ikut terhapus melalui foreign key ON DELETE CASCADE.
 */
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth.php';

wajib_login_admin();

if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !csrf_valid($_POST['csrf_token'] ?? null)) {
    set_flash('danger', 'Permintaan hapus tidak valid. Silakan coba lagi dari halaman Kelola Produk.');
    header('Location: produk.php');
    exit;
}

$idProduk = filter_var($_POST['id_product'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);

if ($idProduk === false) {
    set_flash('danger', 'Produk yang ingin dihapus tidak ditemukan.');
    header('Location: produk.php');
    exit;
}

// Ambil data produk dulu untuk memastikan produk ada dan mengetahui gambar yang dipakai.
$stmt = $pdo->prepare('SELECT id_product, nama_produk, gambar FROM products WHERE id_product = ?');
$stmt->execute([$idProduk]);
$produk = $stmt->fetch();

if (!$produk) {
    set_flash('danger', 'Produk yang ingin dihapus tidak ditemukan.');
    header('Location: produk.php');
    exit;
}

$stmt = $pdo->prepare('DELETE FROM products WHERE id_product = ?');
$stmt->execute([$idProduk]);

// Hapus file gambar unggahan admin jika produk yang dihapus memakai gambar dari folder uploads.
$gambar = str_replace('\\', '/', (string) $produk['gambar']);
if (strpos($gambar, 'uploads/products/') === 0) {
    $pathGambar = __DIR__ . '/../' . $gambar;
    if (is_file($pathGambar)) {
        @unlink($pathGambar);
    }
}

set_flash('success', 'Produk "' . $produk['nama_produk'] . '" berhasil dihapus.');
header('Location: produk.php');
exit;
