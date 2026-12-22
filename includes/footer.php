</main>

<footer class="site-footer mt-auto">
    <div class="container">
        <p class="mb-0">Proyek mahasiswa, bukan situs resmi H&amp;M. Data produk dan stok adalah data dummy.</p>
    </div>
</footer>

<script src="<?= e($rootPrefix ?? '') ?>assets/vendor/bootstrap/bootstrap.bundle.min.js"></script>
<?php foreach (($pageScripts ?? []) as $script): ?>
<script src="<?= e(($rootPrefix ?? '') . $script) ?>"></script>
<?php endforeach; ?>
</body>
</html>
