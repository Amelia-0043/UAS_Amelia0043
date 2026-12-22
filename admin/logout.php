<?php
/**
 * Logout admin. Hanya menerima POST dengan CSRF token yang valid.
 */
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth.php';

wajib_login_admin();

if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !csrf_valid($_POST['csrf_token'] ?? null)) {
    set_flash('warning', 'Permintaan keluar tidak valid. Silakan gunakan tombol Keluar.');
    header('Location: index.php');
    exit;
}

// Kosongkan data session dan hapus cookie session.
$_SESSION = [];
if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
}
session_destroy();

header('Location: login.php?keluar=1');
exit;
