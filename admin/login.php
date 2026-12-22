<?php
/**
 * Halaman login admin.
 * Password diverifikasi dengan password_verify() terhadap hash di database.
 */
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth.php';

if (admin_login_aktif()) {
    header('Location: index.php');
    exit;
}

$error = '';
$email = '';
$info = (($_GET['keluar'] ?? '') === '1') ? 'Anda telah keluar dari halaman admin.' : '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $email = is_string($_POST['email'] ?? null) ? trim($_POST['email']) : '';
    $password = is_string($_POST['password'] ?? null) ? $_POST['password'] : '';
    $token = $_POST['csrf_token'] ?? null;

    if (!csrf_valid($token)) {
        $error = 'Sesi formulir sudah berakhir. Silakan muat ulang halaman lalu coba lagi.';
    } elseif ($email === '' || $password === '') {
        $error = 'Email dan password wajib diisi.';
    } elseif (strlen($email) > 150 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $error = 'Format email tidak valid.';
    } elseif (strlen($password) > 200) {
        $error = 'Email atau password salah.';
    } else {
        $stmt = $pdo->prepare(
            'SELECT id_user, nama, email, password, role
             FROM users
             WHERE email = ?
             LIMIT 1'
        );
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if ($user && $user['role'] === 'admin' && password_verify($password, $user['password'])) {
            admin_login((int) $user['id_user'], $user['nama'], $user['email']);
            set_flash('success', 'Selamat datang, ' . $user['nama'] . '!');
            header('Location: index.php');
            exit;
        }

        // Pesan yang sama untuk email salah maupun password salah.
        $error = 'Email atau password salah.';
    }
}

$pageTitle = 'Login Admin';
$rootPrefix = '../';
$activeNav = 'login';
require __DIR__ . '/../includes/header.php';
?>

<section class="login-section">
    <div class="container">
        <div class="login-card">
            <div class="login-icon" aria-hidden="true">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M8 1a2.5 2.5 0 0 1 2.5 2.5V5h1A1.5 1.5 0 0 1 13 6.5v6A1.5 1.5 0 0 1 11.5 14h-7A1.5 1.5 0 0 1 3 12.5v-6A1.5 1.5 0 0 1 4.5 5h1V3.5A2.5 2.5 0 0 1 8 1m0 1a1.5 1.5 0 0 0-1.5 1.5V5h3V3.5A1.5 1.5 0 0 0 8 2m.5 6.25a.5.5 0 0 0-1 0v1.5a.5.5 0 0 0 1 0z"/>
                </svg>
            </div>

            <h1 class="login-title">Login Admin</h1>
            <p class="login-subtitle">Masuk untuk mengelola produk dan stok.</p>

            <?php if ($info !== ''): ?>
                <div class="alert alert-info" role="status"><?= e($info) ?></div>
            <?php endif; ?>

            <?php if ($error !== ''): ?>
                <div class="alert alert-danger" role="alert"><?= e($error) ?></div>
            <?php endif; ?>

            <form method="post" action="login.php">
                <?= csrf_field() ?>

                <div class="mb-3">
                    <label for="email" class="form-label">Email</label>
                    <input type="email" class="form-control" id="email" name="email"
                           value="<?= e($email) ?>" maxlength="150" autocomplete="email"
                           placeholder="nama@email.com" required autofocus>
                </div>

                <div class="mb-4">
                    <label for="password" class="form-label">Password</label>
                    <input type="password" class="form-control" id="password" name="password"
                           maxlength="200" autocomplete="current-password" required>
                </div>

                <button type="submit" class="btn btn-hm w-100">Masuk</button>
            </form>
        </div>
    </div>
</section>

<?php require __DIR__ . '/../includes/footer.php'; ?>
