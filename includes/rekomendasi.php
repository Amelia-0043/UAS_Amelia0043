<?php
/**
 * Layanan Rekomendasi Outfit AI.
 *
 * Alur:
 * 1. Ambil produk yang dipilih dan seluruh katalog dari database.
 * 2. Kirim data ke Gemini API (gaya, tujuan, produk dipilih, daftar katalog).
 * 3. Uraikan jawaban JSON AI.
 * 4. Validasi setiap id_product ke database (harus ada, unik, dan bukan produk yang dipilih).
 * 5. Simpan hasil yang sudah tervalidasi ke tabel outfit_recommendations.
 */

require_once __DIR__ . '/functions.php';

const MAKS_ITEM_REKOMENDASI = 4;
const GEMINI_URL_DASAR = 'https://generativelanguage.googleapis.com/v1beta';

class ProdukTidakDitemukanException extends RuntimeException
{
}

class AiGagalException extends RuntimeException
{
}

/**
 * Mengambil seluruh katalog untuk dikirim ke AI.
 * Data yang dikirim: id_product, nama_produk, kategori, warna, deskripsi.
 *
 * @return array<int, array{id_product:int, nama_produk:string, kategori:string, warna:array<int,string>, deskripsi:string}>
 */
function ambil_katalog_untuk_ai(PDO $pdo): array
{
    $stmt = $pdo->prepare('SELECT id_product, nama_produk, kategori, deskripsi FROM products ORDER BY id_product');
    $stmt->execute();
    $daftarProduk = $stmt->fetchAll();

    $stmt = $pdo->prepare('SELECT id_product, warna FROM product_variants ORDER BY id_product, id_variant');
    $stmt->execute();
    $warnaPerProduk = [];

    foreach ($stmt->fetchAll() as $varian) {
        $idProduk = (int) $varian['id_product'];
        if (!isset($warnaPerProduk[$idProduk])) {
            $warnaPerProduk[$idProduk] = [];
        }
        if (!in_array($varian['warna'], $warnaPerProduk[$idProduk], true)) {
            $warnaPerProduk[$idProduk][] = $varian['warna'];
        }
    }

    $katalog = [];
    foreach ($daftarProduk as $produk) {
        $idProduk = (int) $produk['id_product'];
        $katalog[] = [
            'id_product'  => $idProduk,
            'nama_produk' => $produk['nama_produk'],
            'kategori'    => $produk['kategori'],
            'warna'       => $warnaPerProduk[$idProduk] ?? [],
            'deskripsi'   => $produk['deskripsi'],
        ];
    }

    return $katalog;
}

/**
 * Menyusun body permintaan Gemini API.
 * responseMimeType + responseSchema meminta AI menjawab dalam JSON yang sesuai format.
 */
function susun_payload_gemini(string $promptSistem, string $promptPengguna): array
{
    return [
        'systemInstruction' => [
            'parts' => [
                ['text' => $promptSistem],
            ],
        ],
        'contents' => [
            [
                'role'  => 'user',
                'parts' => [
                    ['text' => $promptPengguna],
                ],
            ],
        ],
        'generationConfig' => [
            'temperature'      => 0.5,
            'maxOutputTokens'  => 2048,
            'responseMimeType' => 'application/json',
            'responseSchema'   => [
                'type'       => 'OBJECT',
                'properties' => [
                    'items' => [
                        'type'  => 'ARRAY',
                        'items' => [
                            'type'       => 'OBJECT',
                            'properties' => [
                                'id_product' => ['type' => 'INTEGER'],
                                'alasan'     => ['type' => 'STRING'],
                            ],
                            'required'   => ['id_product', 'alasan'],
                        ],
                    ],
                    'penjelasan' => ['type' => 'STRING'],
                ],
                'required'   => ['items', 'penjelasan'],
            ],
        ],
    ];
}

/**
 * Memanggil Gemini API lewat cURL dan mengembalikan teks jawaban model.
 * API key dikirim lewat header (bukan URL) dan tidak pernah ditampilkan ke pengguna.
 *
 * @param array{api_key?:string, model?:string} $gemini
 * @throws AiGagalException jika konfigurasi belum lengkap atau layanan gagal.
 */
function minta_teks_gemini(array $gemini, array $payload, ?string $urlDasar = null): string
{
    if (!function_exists('curl_init')) {
        error_log('Rekomendasi AI: ekstensi cURL PHP tidak tersedia.');
        throw new AiGagalException('Maaf, rekomendasi AI belum bisa dibuat saat ini. Silakan coba lagi nanti.');
    }

    $apiKey = trim((string) ($gemini['api_key'] ?? ''));
    $model = trim((string) ($gemini['model'] ?? ''));

    if ($apiKey === '' || strpos($apiKey, 'GANTI_') === 0 || $model === '') {
        error_log('Rekomendasi AI: API key atau model Gemini belum diatur dengan benar di config.php.');
        throw new AiGagalException('Maaf, rekomendasi AI belum tersedia karena konfigurasi API belum lengkap. Silakan hubungi admin.');
    }

    $modelBersih = preg_replace('#^models/#', '', $model);
    $url = rtrim($urlDasar ?? GEMINI_URL_DASAR, '/')
        . '/models/' . rawurlencode($modelBersih) . ':generateContent';

    $body = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($body === false) {
        error_log('Rekomendasi AI: gagal menyusun body permintaan JSON.');
        throw new AiGagalException('Maaf, rekomendasi AI belum bisa dibuat saat ini. Silakan coba lagi nanti.');
    }

    $respons = false;
    $kodeHttp = 0;
    $galatCurl = '';

    // Coba ulang sekali bila Gemini mengembalikan gangguan sementara (HTTP 5xx).
    for ($percobaan = 1; $percobaan <= 2; $percobaan++) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_POSTFIELDS     => $body,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER     => [
                'Content-Type: application/json',
                'x-goog-api-key: ' . $apiKey,
            ],
            CURLOPT_CONNECTTIMEOUT => 8,
            CURLOPT_TIMEOUT        => 25,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_SSL_VERIFYHOST => 2,
        ]);

        $respons = curl_exec($ch);
        $kodeHttp = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $galatCurl = curl_error($ch);
        curl_close($ch);

        if ($respons !== false && $kodeHttp === 200) {
            break;
        }

        $gangguanSementara = $respons !== false && in_array($kodeHttp, [500, 502, 503, 504], true);
        if ($percobaan === 1 && $gangguanSementara) {
            error_log('Rekomendasi AI: HTTP ' . $kodeHttp . ' dari Gemini, mencoba ulang sekali.');
            usleep(800000);
            continue;
        }

        break;
    }

    if ($respons === false) {
        error_log('Rekomendasi AI: cURL gagal - ' . $galatCurl);
        throw new AiGagalException('Maaf, layanan AI tidak dapat dihubungi. Periksa koneksi internet lalu coba lagi.');
    }

    if ($kodeHttp !== 200) {
        error_log('Rekomendasi AI: HTTP ' . $kodeHttp . ' - ' . substr((string) $respons, 0, 500));

        if ($kodeHttp === 429) {
            throw new AiGagalException('Maaf, layanan AI sedang sibuk atau kuota habis. Silakan coba lagi beberapa saat lagi.');
        }
        if ($kodeHttp === 401 || $kodeHttp === 403) {
            throw new AiGagalException('Maaf, rekomendasi AI belum bisa diakses karena konfigurasi API tidak valid. Silakan hubungi admin.');
        }
        if ($kodeHttp === 404) {
            throw new AiGagalException('Maaf, model AI yang dikonfigurasi tidak ditemukan. Silakan hubungi admin.');
        }
        throw new AiGagalException('Maaf, layanan AI sedang mengalami gangguan. Silakan coba lagi beberapa saat lagi.');
    }

    $data = json_decode((string) $respons, true);
    if (!is_array($data)) {
        error_log('Rekomendasi AI: respons Gemini bukan JSON yang valid.');
        throw new AiGagalException('Maaf, jawaban AI tidak dapat diproses. Silakan coba lagi.');
    }

    if (empty($data['candidates']) && !empty($data['promptFeedback']['blockReason'])) {
        error_log('Rekomendasi AI: permintaan diblokir - ' . $data['promptFeedback']['blockReason']);
        throw new AiGagalException('Maaf, AI tidak dapat membuat rekomendasi untuk pilihan tersebut. Silakan coba pilihan lain.');
    }

    $kandidat = $data['candidates'][0] ?? null;
    if (!is_array($kandidat)) {
        error_log('Rekomendasi AI: Gemini tidak mengembalikan kandidat jawaban.');
        throw new AiGagalException('Maaf, AI tidak memberikan jawaban. Silakan coba lagi.');
    }

    $finishReason = (string) ($kandidat['finishReason'] ?? '');
    if ($finishReason !== '' && $finishReason !== 'STOP') {
        error_log('Rekomendasi AI: finishReason ' . $finishReason);
        throw new AiGagalException('Maaf, AI tidak dapat menyelesaikan rekomendasi. Silakan coba lagi.');
    }

    $teks = '';
    foreach (($kandidat['content']['parts'] ?? []) as $part) {
        if (!is_array($part) || !isset($part['text']) || !is_string($part['text'])) {
            continue;
        }
        if (!empty($part['thought'])) {
            continue;
        }
        $teks .= $part['text'];
    }

    $teks = trim($teks);
    if ($teks === '') {
        error_log('Rekomendasi AI: teks jawaban Gemini kosong.');
        throw new AiGagalException('Maaf, AI tidak memberikan jawaban. Silakan coba lagi.');
    }

    return $teks;
}

/**
 * Menguraikan teks jawaban AI menjadi struktur:
 * ['items' => [['id_product' => int, 'alasan' => string], ...], 'penjelasan' => string]
 *
 * @throws AiGagalException jika jawaban bukan JSON yang sesuai format.
 */
function uraikan_jawaban_ai(string $teks): array
{
    $bersih = trim($teks);

    // Berjaga-jaga jika AI membungkus JSON dengan code fence markdown.
    if (preg_match('/^```(?:json)?\s*(.*?)\s*```$/is', $bersih, $cocok)) {
        $bersih = trim($cocok[1]);
    }

    $data = json_decode($bersih, true);
    if (!is_array($data) || !isset($data['items']) || !is_array($data['items'])) {
        error_log('Rekomendasi AI: format JSON tidak sesuai - ' . substr($teks, 0, 500));
        throw new AiGagalException('Maaf, jawaban AI tidak dapat diproses. Silakan coba lagi.');
    }

    $items = [];
    foreach ($data['items'] as $item) {
        if (!is_array($item)) {
            continue;
        }

        $idMentah = $item['id_product'] ?? null;
        $idProduk = 0;
        if (is_int($idMentah)) {
            $idProduk = $idMentah;
        } elseif (is_string($idMentah) && ctype_digit(trim($idMentah))) {
            $idProduk = (int) trim($idMentah);
        }

        $alasan = isset($item['alasan']) && is_string($item['alasan']) ? trim($item['alasan']) : '';
        if ($idProduk <= 0 || $alasan === '') {
            continue;
        }

        $alasan = function_exists('mb_substr') ? mb_substr($alasan, 0, 300) : substr($alasan, 0, 300);
        $items[] = ['id_product' => $idProduk, 'alasan' => $alasan];
    }

    $penjelasan = isset($data['penjelasan']) && is_string($data['penjelasan']) ? trim($data['penjelasan']) : '';
    $penjelasan = function_exists('mb_substr') ? mb_substr($penjelasan, 0, 600) : substr($penjelasan, 0, 600);

    return ['items' => $items, 'penjelasan' => $penjelasan];
}

/**
 * Memvalidasi item rekomendasi ke database:
 * - id_product harus ada di tabel products,
 * - produk yang sedang dipilih tidak boleh muncul sebagai produk pelengkap,
 * - duplikat diabaikan, maksimal MAKS_ITEM_REKOMENDASI item.
 *
 * @throws AiGagalException jika tidak ada satu pun item yang valid.
 */
function validasi_item_rekomendasi(PDO $pdo, array $hasilAi, int $idProdukTerpilih): array
{
    $kandidat = $hasilAi['items'];
    if (!$kandidat) {
        throw new AiGagalException('Maaf, AI tidak memberikan rekomendasi produk yang bisa ditampilkan. Silakan coba lagi.');
    }

    $idKandidat = array_values(array_unique(array_map(static function (array $item): int {
        return (int) $item['id_product'];
    }, $kandidat)));

    $placeholders = implode(', ', array_fill(0, count($idKandidat), '?'));
    $stmt = $pdo->prepare(
        'SELECT id_product, nama_produk, kategori, harga, gambar
         FROM products
         WHERE id_product IN (' . $placeholders . ')'
    );
    $stmt->execute($idKandidat);

    $petaProduk = [];
    foreach ($stmt->fetchAll() as $produk) {
        $petaProduk[(int) $produk['id_product']] = $produk;
    }

    $itemsFinal = [];
    $idTerpakai = [];

    foreach ($kandidat as $item) {
        $id = (int) $item['id_product'];

        if ($id === $idProdukTerpilih) {
            continue;
        }
        if (isset($idTerpakai[$id])) {
            continue;
        }
        if (!isset($petaProduk[$id])) {
            // id_product dari AI tidak ada di database: jangan pernah ditampilkan.
            continue;
        }

        $produk = $petaProduk[$id];
        $harga = (int) $produk['harga'];
        $itemsFinal[] = [
            'id_product'    => $id,
            'nama_produk'   => $produk['nama_produk'],
            'kategori'      => $produk['kategori'],
            'harga'         => $harga,
            'harga_format'  => format_rupiah($harga),
            'gambar'        => gambar_produk($produk['gambar']),
            'alasan'        => $item['alasan'],
        ];
        $idTerpakai[$id] = true;

        if (count($itemsFinal) >= MAKS_ITEM_REKOMENDASI) {
            break;
        }
    }

    if (!$itemsFinal) {
        error_log('Rekomendasi AI: tidak ada id_product valid dari jawaban AI.');
        throw new AiGagalException('Maaf, AI tidak memberikan rekomendasi produk yang valid. Silakan coba lagi.');
    }

    $penjelasan = trim((string) ($hasilAi['penjelasan'] ?? ''));
    if ($penjelasan === '') {
        $penjelasan = 'Berikut produk pelengkap yang cocok untuk dipadukan dengan pilihan Anda.';
    }

    return ['items' => $itemsFinal, 'penjelasan' => $penjelasan];
}

/**
 * Membuat rekomendasi outfit, memvalidasinya, lalu menyimpannya ke database.
 *
 * @param callable|null $pemanggilAi Opsional (untuk pengujian): function(array $gemini, array $payload): string
 * @throws ProdukTidakDitemukanException|AiGagalException
 */
function buat_rekomendasi_outfit(
    PDO $pdo,
    array $config,
    int $idProduk,
    string $gaya,
    string $tujuan,
    ?callable $pemanggilAi = null
): array {
    if (!in_array($gaya, GAYA_REKOMENDASI, true)) {
        throw new InvalidArgumentException('Pilihan gaya tidak valid.');
    }
    if (!in_array($tujuan, TUJUAN_REKOMENDASI, true)) {
        throw new InvalidArgumentException('Pilihan tujuan tidak valid.');
    }

    $katalogAi = ambil_katalog_untuk_ai($pdo);
    $produkTerpilih = null;

    foreach ($katalogAi as $produk) {
        if ($produk['id_product'] === $idProduk) {
            $produkTerpilih = $produk;
            break;
        }
    }

    if (!$produkTerpilih) {
        throw new ProdukTidakDitemukanException('Produk tidak ditemukan.');
    }

    $promptSistem = <<<'PROMPT'
Kamu adalah asisten stylist fashion yang membantu pengguna memilih produk pelengkap outfit dari katalog toko.

Aturan wajib:
1. Rekomendasikan 2 sampai 4 produk pelengkap yang cocok dipadukan dengan produk yang dipilih pengguna.
2. Jangan merekomendasikan produk yang sedang dipilih pengguna.
3. Hanya pilih produk yang id_product-nya ada pada daftar_produk_katalog. Jangan mengarang produk atau id.
4. Pilih kategori yang saling melengkapi agar outfit lengkap (misalnya atasan dengan bawahan, sepatu, tas, atau outer) dan sesuai dengan preferensi gaya serta tujuan penggunaan.
5. Tulis alasan singkat untuk setiap produk, maksimal 25 kata, dalam bahasa Indonesia.
6. Tulis penjelasan singkat 1-2 kalimat tentang keseluruhan paduan outfit, dalam bahasa Indonesia.
7. Jawab HANYA dengan JSON valid tanpa teks lain, dengan format persis:
{"items":[{"id_product":1,"alasan":"..."}],"penjelasan":"..."}
PROMPT;

    $permintaan = [
        'produk_dipilih'         => $produkTerpilih,
        'preferensi_gaya'        => $gaya,
        'tujuan_penggunaan'      => $tujuan,
        'daftar_produk_katalog'  => $katalogAi,
    ];

    $jsonPermintaan = json_encode($permintaan, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    if ($jsonPermintaan === false) {
        error_log('Rekomendasi AI: gagal menyusun data permintaan.');
        throw new AiGagalException('Maaf, rekomendasi AI belum bisa dibuat saat ini. Silakan coba lagi nanti.');
    }

    $promptPengguna = "Buat rekomendasi outfit berdasarkan data berikut:\n" . $jsonPermintaan;
    $payload = susun_payload_gemini($promptSistem, $promptPengguna);

    $gemini = $config['gemini'] ?? [];
    if (!is_array($gemini)) {
        $gemini = [];
    }

    $pemanggil = $pemanggilAi ?? 'minta_teks_gemini';

    try {
        $teksJawaban = $pemanggil($gemini, $payload);
    } catch (AiGagalException $e) {
        throw $e;
    } catch (Throwable $e) {
        error_log('Rekomendasi AI: pemanggil AI gagal - ' . $e->getMessage());
        throw new AiGagalException('Maaf, rekomendasi AI belum bisa dibuat saat ini. Silakan coba lagi beberapa saat lagi.');
    }

    if (!is_string($teksJawaban) || trim($teksJawaban) === '') {
        throw new AiGagalException('Maaf, AI tidak memberikan jawaban. Silakan coba lagi.');
    }

    $hasilAi = uraikan_jawaban_ai($teksJawaban);
    $hasilFinal = validasi_item_rekomendasi($pdo, $hasilAi, $idProduk);

    // Data yang disimpan hanya item yang sudah tervalidasi.
    $untukDisimpan = [
        'items'      => [],
        'penjelasan' => $hasilFinal['penjelasan'],
    ];
    foreach ($hasilFinal['items'] as $item) {
        $untukDisimpan['items'][] = [
            'id_product' => $item['id_product'],
            'alasan'     => $item['alasan'],
        ];
    }

    $jsonSimpan = json_encode($untukDisimpan, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($jsonSimpan === false) {
        error_log('Rekomendasi AI: gagal mengubah hasil menjadi JSON.');
        throw new AiGagalException('Maaf, rekomendasi gagal disimpan. Silakan coba lagi.');
    }

    try {
        $stmt = $pdo->prepare(
            'INSERT INTO outfit_recommendations
                (id_user, id_product, preferensi_gaya, tujuan_penggunaan, hasil_rekomendasi)
             VALUES
                (NULL, ?, ?, ?, ?)'
        );
        $stmt->execute([$idProduk, $gaya, $tujuan, $jsonSimpan]);
        $idRekomendasi = (int) $pdo->lastInsertId();
    } catch (Throwable $e) {
        error_log('Rekomendasi AI: gagal menyimpan ke database - ' . $e->getMessage());
        throw new AiGagalException('Maaf, rekomendasi gagal disimpan. Silakan coba lagi.');
    }

    return [
        'id_recommendation' => $idRekomendasi,
        'items'             => $hasilFinal['items'],
        'penjelasan'        => $hasilFinal['penjelasan'],
    ];
}
