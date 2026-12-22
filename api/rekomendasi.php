<?php
/**
 * API Rekomendasi Outfit AI.
 *
 * Menerima POST JSON:
 * {"csrf_token":"...","id_product":1,"gaya":"Casual","tujuan":"Kuliah"}
 *
 * Mengembalikan JSON:
 * {"success":true,"data":{"id_recommendation":1,"items":[...],"penjelasan":"..."}}
 */
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth.php';
require_once __DIR__ . '/../includes/rekomendasi.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

/**
 * Mengirim respons JSON lalu menghentikan skrip.
 */
function kirimJson(array $data, int $kodeHttp = 200): void
{
    http_response_code($kodeHttp);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    header('Allow: POST');
    kirimJson(['success' => false, 'message' => 'Metode tidak diizinkan.'], 405);
}

$tipeKonten = (string) ($_SERVER['CONTENT_TYPE'] ?? '');
if (stripos($tipeKonten, 'application/json') === false) {
    kirimJson(['success' => false, 'message' => 'Format permintaan harus JSON.'], 415);
}

$bodyMentah = (string) file_get_contents('php://input');
if (strlen($bodyMentah) > 10000) {
    kirimJson(['success' => false, 'message' => 'Permintaan terlalu besar.'], 413);
}

$data = json_decode($bodyMentah, true);
$objek = json_decode($bodyMentah);
if (!is_array($data) || !is_object($objek)) {
    kirimJson(['success' => false, 'message' => 'Format permintaan tidak valid.'], 400);
}

// CSRF token dari session halaman detail produk
if (!csrf_valid($data['csrf_token'] ?? null)) {
    kirimJson(['success' => false, 'message' => 'Sesi formulir sudah berakhir. Muat ulang halaman lalu coba lagi.'], 403);
}

$idProduk = filter_var($data['id_product'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
if ($idProduk === false) {
    kirimJson(['success' => false, 'message' => 'Produk yang dipilih tidak valid.'], 400);
}

$gaya = is_string($data['gaya'] ?? null) ? trim($data['gaya']) : '';
if (!in_array($gaya, GAYA_REKOMENDASI, true)) {
    kirimJson(['success' => false, 'message' => 'Pilihan gaya tidak valid.'], 400);
}

$tujuan = is_string($data['tujuan'] ?? null) ? trim($data['tujuan']) : '';
if (!in_array($tujuan, TUJUAN_REKOMENDASI, true)) {
    kirimJson(['success' => false, 'message' => 'Pilihan tujuan tidak valid.'], 400);
}

try {
    $hasil = buat_rekomendasi_outfit($pdo, $config, (int) $idProduk, $gaya, $tujuan);
    kirimJson(['success' => true, 'data' => $hasil], 200);
} catch (ProdukTidakDitemukanException $e) {
    kirimJson(['success' => false, 'message' => 'Produk tidak ditemukan.'], 404);
} catch (InvalidArgumentException $e) {
    kirimJson(['success' => false, 'message' => $e->getMessage()], 400);
} catch (AiGagalException $e) {
    // Pesan dari AiGagalException sudah berupa pesan ramah untuk pengguna.
    kirimJson(['success' => false, 'message' => $e->getMessage()], 502);
} catch (Throwable $e) {
    error_log('API rekomendasi gagal: ' . $e->getMessage());
    kirimJson(['success' => false, 'message' => 'Maaf, terjadi kesalahan saat membuat rekomendasi. Silakan coba lagi.'], 500);
}
