<?php
declare(strict_types=1);

/**
 * Koneksi database menggunakan PDO.
 *
 * File ini di-include oleh halaman yang membutuhkan database.
 * Setelah di-include, variabel $pdo dan $config siap dipakai.
 */

$config = require __DIR__ . '/../config.php';
$db = $config['db'];

$dsn = 'mysql:host=' . $db['host']
     . ';port=' . $db['port']
     . ';dbname=' . $db['name']
     . ';charset=' . $db['charset'];

try {
    $pdo = new PDO($dsn, $db['user'], $db['pass'], [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);
} catch (PDOException $e) {
    // Detail error hanya dicatat ke log server, tidak ditampilkan ke pengunjung.
    error_log('Koneksi database gagal: ' . $e->getMessage());
    http_response_code(500);
    exit('Koneksi database gagal. Pastikan MySQL sudah berjalan dan database sudah diimpor.');
}
