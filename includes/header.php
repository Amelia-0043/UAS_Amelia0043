<?php
require_once __DIR__ . '/functions.php';

$pageTitle  = $pageTitle ?? 'H&M Smart Shopping Assistant';
$rootPrefix = $rootPrefix ?? '';
$activeNav  = $activeNav ?? '';
$pageScripts = $pageScripts ?? [];

$judulLengkap = ($pageTitle === 'H&M Smart Shopping Assistant')
    ? $pageTitle
    : $pageTitle . ' | H&M Smart Shopping Assistant';
?>
<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="H&M Smart Shopping Assistant - katalog produk fashion dengan pengecekan stok toko.">
    <title><?= e($judulLengkap) ?></title>
    <link rel="icon" type="image/svg+xml" href="<?= e($rootPrefix) ?>assets/img/favicon.svg">
    <link rel="stylesheet" href="<?= e($rootPrefix) ?>assets/vendor/bootstrap/bootstrap.min.css">
    <link rel="stylesheet" href="<?= e($rootPrefix) ?>assets/css/style.css">
</head>
<body class="d-flex flex-column min-vh-100">
<a class="skip-link" href="#konten-utama">Lewati ke konten utama</a>

<header>
    <nav class="navbar navbar-expand-lg navbar-hm sticky-top" aria-label="Navigasi utama">
        <div class="container">
            <a class="navbar-brand" href="<?= e($rootPrefix) ?>index.php">
                <span class="brand-mark">H&amp;M</span>
                <span class="brand-name">Smart Shopping Assistant</span>
            </a>

            <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarUtama"
                    aria-controls="navbarUtama" aria-expanded="false" aria-label="Buka menu navigasi">
                <span class="navbar-toggler-icon"></span>
            </button>

            <div class="collapse navbar-collapse" id="navbarUtama">
                <ul class="navbar-nav ms-auto align-items-lg-center gap-lg-1">
                    <li class="nav-item">
                        <a class="nav-link nav-link-hm<?= $activeNav === 'katalog' ? ' active' : '' ?>"
                           href="<?= e($rootPrefix) ?>index.php"
                           <?= $activeNav === 'katalog' ? 'aria-current="page"' : '' ?>>Katalog</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link nav-link-hm<?= $activeNav === 'login' ? ' active' : '' ?>"
                           href="<?= e($rootPrefix) ?>admin/login.php"
                           <?= $activeNav === 'login' ? 'aria-current="page"' : '' ?>>Login Admin</a>
                    </li>
                </ul>
            </div>
        </div>
    </nav>
</header>

<main id="konten-utama" class="flex-grow-1">
