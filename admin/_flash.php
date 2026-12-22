<?php foreach (ambil_flash() as $flash): ?>
    <div class="alert alert-<?= e($flash['tipe']) ?> alert-dismissible fade show admin-alert" role="alert">
        <?= e($flash['pesan']) ?>
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Tutup notifikasi"></button>
    </div>
<?php endforeach; ?>
