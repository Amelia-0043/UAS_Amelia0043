<?php
/**
 * Session, CSRF token, pesan flash, dan autentikasi admin.
 * Dipakai oleh semua halaman di folder admin/.
 * Halaman detail produk juga memakai file ini untuk membuat CSRF token
 * pada form Rekomendasi Outfit AI (tanpa memerlukan login admin).
 */
require_once __DIR__ . '/functions.php';

if (session_status() !== PHP_SESSION_ACTIVE) {
    ini_set('session.use_strict_mode', '1');

    $pakaiHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['SERVER_PORT'] ?? '') === '443');

    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'httponly' => true,
        'samesite' => 'Lax',
        'secure'   => $pakaiHttps,
    ]);
    session_start();
}

// Halaman admin tidak boleh disimpan di cache browser (misalnya setelah logout).
if (!headers_sent()) {
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    header('Pragma: no-cache');
}

/**
 * Menyimpan data admin yang sedang login ke session.
 */
function admin_login(int $idUser, string $nama, string $email): void
{
    session_regenerate_id(true);
    $_SESSION['admin'] = [
        'id_user' => $idUser,
        'nama'    => $nama,
        'email'   => $email,
    ];
}

function admin_login_aktif(): bool
{
    return isset($_SESSION['admin']['id_user']);
}

/**
 * @return array{id_user:int, nama:string, email:string}|null
 */
function admin_saat_ini(): ?array
{
    return $_SESSION['admin'] ?? null;
}

/**
 * Mengalihkan ke halaman login jika admin belum login.
 */
function wajib_login_admin(): void
{
    if (!admin_login_aktif()) {
        header('Location: login.php');
        exit;
    }
}

/**
 * Mengambil (atau membuat) CSRF token untuk session saat ini.
 */
function csrf_token(): string
{
    if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

/**
 * Input hidden CSRF untuk form POST.
 */
function csrf_field(): string
{
    return '<input type="hidden" name="csrf_token" value="' . e(csrf_token()) . '">';
}

function csrf_valid($token): bool
{
    return is_string($token) && $token !== '' && hash_equals(csrf_token(), $token);
}

/**
 * Menyimpan pesan flash yang ditampilkan sekali di halaman berikutnya.
 */
function set_flash(string $tipe, string $pesan): void
{
    if (!in_array($tipe, ['success', 'danger', 'warning', 'info'], true)) {
        $tipe = 'info';
    }
    $_SESSION['flash'][] = ['tipe' => $tipe, 'pesan' => $pesan];
}

/**
 * @return array<int, array{tipe:string, pesan:string}>
 */
function ambil_flash(): array
{
    $flash = $_SESSION['flash'] ?? [];
    unset($_SESSION['flash']);
    return is_array($flash) ? $flash : [];
}
