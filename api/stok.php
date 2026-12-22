<?php
/**
 * API cek stok.
 * Contoh: api/stok.php?id_variant=1&id_store=1
 *
 * Mengembalikan JSON:
 * {"success":true,"stock":14,"status":"Tersedia","status_code":"tersedia"}
 */
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/functions.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

/**
 * Mengirim respons JSON lalu menghentikan skrip.
 */
function kirimJson(array $data, int $kodeHttp = 200): void
{
    http_response_code($kodeHttp);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    header('Allow: GET');
    kirimJson(['success' => false, 'message' => 'Metode tidak diizinkan.'], 405);
}

$idVariant = filter_var($_GET['id_variant'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
$idStore = filter_var($_GET['id_store'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);

if ($idVariant === false || $idStore === false) {
    kirimJson([
        'success' => false,
        'message' => 'Parameter id_variant dan id_store harus berupa angka positif.',
    ], 400);
}

// Pastikan varian dan toko ada, lalu ambil stoknya.
// LEFT JOIN: jika baris stok belum ada, jumlah stok dianggap 0 (Habis).
$stmt = $pdo->prepare(
    'SELECT i.jumlah_stok
     FROM product_variants v
     JOIN stores s ON s.id_store = ?
     LEFT JOIN inventory i ON i.id_variant = v.id_variant AND i.id_store = s.id_store
     WHERE v.id_variant = ?'
);
$stmt->execute([$idStore, $idVariant]);
$baris = $stmt->fetch();

if ($baris === false) {
    kirimJson(['success' => false, 'message' => 'Varian atau toko tidak ditemukan.'], 404);
}

$stok = (int) ($baris['jumlah_stok'] ?? 0);
$status = status_stok($stok);

kirimJson([
    'success'     => true,
    'stock'       => $stok,
    'status'      => $status['label'],
    'status_code' => $status['kode'],
]);
