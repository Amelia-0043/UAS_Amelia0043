<?php
/**
 * CONTOH KONFIGURASI APLIKASI
 *
 * Cara pakai:
 * 1. Salin file ini menjadi config.php.
 * 2. Sesuaikan pengaturan database jika berbeda.
 * 3. Isi api_key dengan API key Gemini Anda.
 * 4. Jangan pernah membagikan config.php yang sudah berisi API key.
 */

return [
    // Pengaturan database MySQL (default XAMPP: user root, password kosong).
    'db' => [
        'host'    => '127.0.0.1',
        'port'    => 3306,
        'name'    => 'hm_smart_shopping',
        'user'    => 'root',
        'pass'    => '',
        'charset' => 'utf8mb4',
    ],

    // Pengaturan Gemini API. API key hanya dipakai di sisi server (PHP).
    // Isi api_key dengan API key Gemini Anda (contoh: dari Google AI Studio).
    // Nama model dapat disesuaikan dengan model Gemini yang tersedia.
    'gemini' => [
        'api_key' => 'GANTI_DENGAN_API_KEY_GEMINI_ANDA',
        'model'   => 'gemini-3.5-flash-lite',
    ],
];
