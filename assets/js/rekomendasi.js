/**
 * Rekomendasi Outfit AI pada halaman detail produk.
 * Mengirim pilihan gaya & tujuan ke api/rekomendasi.php, menampilkan indikator loading,
 * lalu menampilkan kartu produk pelengkap yang bisa diklik.
 */
(function () {
    'use strict';

    var form = document.getElementById('formRekomendasi');
    if (!form) {
        return;
    }

    var panel = document.getElementById('rekomendasiAi');
    var tombol = document.getElementById('tombolRekomendasi');
    var statusBox = document.getElementById('statusRekomendasi');
    var hasilBox = document.getElementById('hasilRekomendasi');
    var penjelasanEl = document.getElementById('penjelasanRekomendasi');
    var daftarEl = document.getElementById('daftarItemRekomendasi');
    var pilihGaya = document.getElementById('gayaRekomendasi');
    var pilihTujuan = document.getElementById('tujuanRekomendasi');

    if (!tombol || !statusBox || !hasilBox || !penjelasanEl || !daftarEl || !pilihGaya || !pilihTujuan) {
        return;
    }

    var apiUrl = form.getAttribute('data-api') || 'api/rekomendasi.php';
    var teksTombolAwal = tombol.textContent;
    var sedangProses = false;

    function buatElemen(tag, kelas, teks) {
        var el = document.createElement(tag);
        if (kelas) {
            el.className = kelas;
        }
        if (teks !== undefined) {
            el.textContent = teks;
        }
        return el;
    }

    function buatGalatApi(pesan) {
        var galat = new Error(pesan);
        galat.dariApi = true;
        return galat;
    }

    function buatIkonPeringatan() {
        var ns = 'http://www.w3.org/2000/svg';
        var ikon = document.createElementNS(ns, 'svg');
        ikon.setAttribute('viewBox', '0 0 16 16');
        ikon.setAttribute('fill', 'currentColor');
        ikon.setAttribute('aria-hidden', 'true');
        var jalur = document.createElementNS(ns, 'path');
        jalur.setAttribute('d', 'M8.982 1.566a1.13 1.13 0 0 0-1.96 0L.165 13.233c-.457.778.091 1.767.98 1.767h13.713c.889 0 1.438-.99.98-1.767zM8 5c.535 0 .954.462.9.995l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 5.995A.905.905 0 0 1 8 5m.002 6a1 1 0 1 1 0 2 1 1 0 0 1 0-2');
        ikon.appendChild(jalur);
        return ikon;
    }

    function tampilkanMemuat() {
        hasilBox.hidden = true;
        statusBox.hidden = false;
        statusBox.className = 'ai-message ai-message-loading';
        statusBox.setAttribute('role', 'status');
        statusBox.innerHTML = '';

        var spinner = buatElemen('span', 'spinner-border spinner-border-sm spinner-hm');
        spinner.setAttribute('aria-hidden', 'true');
        statusBox.appendChild(spinner);
        statusBox.appendChild(buatElemen('span', '', 'AI sedang menyusun rekomendasi outfit...'));
    }

    function tampilkanGagal(pesan) {
        hasilBox.hidden = true;
        statusBox.hidden = false;
        statusBox.className = 'ai-message ai-message-error';
        statusBox.setAttribute('role', 'alert');
        statusBox.innerHTML = '';
        statusBox.appendChild(buatIkonPeringatan());
        statusBox.appendChild(buatElemen('span', '', pesan));
    }

    function buatKartuProduk(item) {
        var artikel = buatElemen('article', 'ai-card');

        var link = buatElemen('a', 'ai-card-link');
        link.href = 'produk.php?id=' + encodeURIComponent(item.id_product);

        var thumb = buatElemen('div', 'ai-card-thumb');
        var gambar = document.createElement('img');
        gambar.src = item.gambar;
        gambar.alt = 'Gambar produk ' + item.nama_produk;
        gambar.width = 600;
        gambar.height = 750;
        gambar.loading = 'lazy';
        gambar.decoding = 'async';
        thumb.appendChild(gambar);

        var body = buatElemen('div', 'ai-card-body');
        body.appendChild(buatElemen('div', 'product-category', item.kategori));
        body.appendChild(buatElemen('h3', 'ai-card-title', item.nama_produk));
        body.appendChild(buatElemen('div', 'ai-card-price', item.harga_format));

        var alasan = buatElemen('p', 'ai-card-reason');
        alasan.appendChild(buatElemen('span', 'ai-reason-label', 'Alasan: '));
        alasan.appendChild(document.createTextNode(item.alasan));
        body.appendChild(alasan);

        var cta = buatElemen('span', 'ai-card-cta', 'Lihat Detail ');
        var panah = buatElemen('span', 'ai-card-arrow', '\u2192');
        panah.setAttribute('aria-hidden', 'true');
        cta.appendChild(panah);
        body.appendChild(cta);

        link.appendChild(thumb);
        link.appendChild(body);
        artikel.appendChild(link);
        return artikel;
    }

    function tampilkanHasil(data) {
        var items = data && Array.isArray(data.items) ? data.items : [];
        if (!items.length) {
            tampilkanGagal('Maaf, rekomendasi AI belum bisa ditampilkan. Silakan coba lagi.');
            return;
        }

        penjelasanEl.textContent = data.penjelasan || '';
        daftarEl.innerHTML = '';
        daftarEl.setAttribute('data-jumlah', String(Math.min(items.length, 4)));
        items.forEach(function (item) {
            daftarEl.appendChild(buatKartuProduk(item));
        });

        statusBox.hidden = true;
        statusBox.innerHTML = '';
        hasilBox.hidden = false;
    }

    form.addEventListener('submit', function (event) {
        event.preventDefault();

        if (sedangProses) {
            return;
        }

        var tokenInput = form.querySelector('input[name="csrf_token"]');
        var produkInput = form.querySelector('input[name="id_product"]');
        var gaya = pilihGaya.value;
        var tujuan = pilihTujuan.value;

        if (!gaya || !tujuan) {
            tampilkanGagal('Silakan pilih gaya dan tujuan terlebih dahulu.');
            return;
        }
        if (!tokenInput || !produkInput) {
            tampilkanGagal('Maaf, formulir rekomendasi tidak lengkap. Muat ulang halaman lalu coba lagi.');
            return;
        }

        var dataKirim = {
            csrf_token: tokenInput.value,
            id_product: parseInt(produkInput.value, 10),
            gaya: gaya,
            tujuan: tujuan
        };

        sedangProses = true;
        tombol.disabled = true;
        tombol.textContent = 'Memproses...';
        if (panel) {
            panel.setAttribute('aria-busy', 'true');
        }
        tampilkanMemuat();

        fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(dataKirim),
            cache: 'no-store'
        })
            .then(function (respons) {
                return respons.text().then(function (teks) {
                    var json = null;
                    try {
                        json = JSON.parse(teks);
                    } catch (error) {
                        json = null;
                    }

                    if (!json || json.success !== true || !json.data) {
                        var pesan = (json && typeof json.message === 'string' && json.message.trim() !== '')
                            ? json.message
                            : 'Maaf, rekomendasi AI belum bisa dibuat. Silakan coba lagi.';
                        throw buatGalatApi(pesan);
                    }
                    return json.data;
                });
            })
            .then(function (data) {
                tampilkanHasil(data);
            })
            .catch(function (galat) {
                var pesan = (galat && galat.dariApi)
                    ? galat.message
                    : 'Maaf, rekomendasi AI belum bisa dibuat karena koneksi atau layanan sedang bermasalah. Silakan coba lagi.';
                tampilkanGagal(pesan);
            })
            .finally(function () {
                sedangProses = false;
                tombol.disabled = false;
                tombol.textContent = teksTombolAwal;
                if (panel) {
                    panel.removeAttribute('aria-busy');
                }
            });
    });
})();
