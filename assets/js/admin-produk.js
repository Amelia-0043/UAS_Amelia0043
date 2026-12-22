/**
 * Form produk admin:
 * 1. Menampilkan nama file gambar yang dipilih.
 * 2. Menambah dan menghapus baris varian warna & ukuran.
 */
(function () {
    'use strict';

    // Bagian 1: nama file gambar yang dipilih
    var inputGambar = document.getElementById('gambar');
    var namaFileGambar = document.getElementById('namaFileGambar');

    if (inputGambar && namaFileGambar) {
        inputGambar.addEventListener('change', function () {
            var file = inputGambar.files && inputGambar.files[0];
            namaFileGambar.textContent = file
                ? 'File dipilih: ' + file.name
                : 'Belum ada file dipilih';
        });
    }

    // Bagian 2: baris varian warna & ukuran
    var wadah = document.getElementById('daftarVarian');
    var tombolTambah = document.getElementById('tambahVarian');
    var template = document.getElementById('templateVarian');

    if (!wadah || !tombolTambah || !template) {
        return;
    }

    tombolTambah.addEventListener('click', function () {
        var barisBaru = template.content.firstElementChild.cloneNode(true);
        wadah.appendChild(barisBaru);

        var inputPertama = barisBaru.querySelector('input');
        if (inputPertama) {
            inputPertama.focus();
        }
    });

    wadah.addEventListener('click', function (event) {
        var tombolHapus = event.target.closest('.btn-hapus-varian');
        if (!tombolHapus || !wadah.contains(tombolHapus)) {
            return;
        }

        var baris = tombolHapus.closest('.varian-row');
        if (!baris) {
            return;
        }

        var semuaBaris = wadah.querySelectorAll('.varian-row');

        if (semuaBaris.length > 1) {
            baris.remove();
        } else {
            // Sisakan satu baris: kosongkan isinya agar bisa diisi ulang.
            var input = baris.querySelectorAll('input');
            input.forEach(function (elemen) {
                elemen.value = '';
            });
            if (input[0]) {
                input[0].focus();
            }
        }
    });
})();
