/**
 * Pengecekan stok pada halaman detail produk.
 * Mengirim id_variant dan id_store ke api/stok.php, lalu menampilkan jumlah dan status stok.
 */
(function () {
    'use strict';

    var panel = document.getElementById('cekStok');
    if (!panel) {
        return;
    }

    var dataEl = document.getElementById('dataVarian');
    var warnaSelect = document.getElementById('pilihWarna');
    var ukuranSelect = document.getElementById('pilihUkuran');
    var tokoSelect = document.getElementById('pilihToko');
    var hasil = document.getElementById('hasilStok');

    if (!dataEl || !warnaSelect || !ukuranSelect || !tokoSelect || !hasil) {
        return;
    }

    var daftarVarian = [];
    try {
        daftarVarian = JSON.parse(dataEl.textContent) || [];
    } catch (error) {
        daftarVarian = [];
    }
    if (!daftarVarian.length) {
        return;
    }

    var apiUrl = panel.getAttribute('data-api') || 'api/stok.php';
    var urutanUkuranAwal = Array.prototype.map.call(ukuranSelect.options, function (opsi) {
        return opsi.value;
    });
    var nomorPermintaan = 0;
    var pengendali = null;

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

    function tampilkanMemuat() {
        hasil.innerHTML = '';
        var pembungkus = buatElemen('div', 'stock-loading');
        var spinner = buatElemen('span', 'spinner-border spinner-border-sm spinner-hm');
        spinner.setAttribute('aria-hidden', 'true');
        pembungkus.appendChild(spinner);
        pembungkus.appendChild(buatElemen('span', '', 'Memeriksa stok...'));
        hasil.appendChild(pembungkus);
    }

    function tampilkanPesan(pesan, kelas) {
        hasil.innerHTML = '';
        var pembungkus = buatElemen('div', kelas);

        if (kelas === 'stock-error') {
            var ns = 'http://www.w3.org/2000/svg';
            var ikon = document.createElementNS(ns, 'svg');
            ikon.setAttribute('viewBox', '0 0 16 16');
            ikon.setAttribute('fill', 'currentColor');
            ikon.setAttribute('aria-hidden', 'true');
            var jalur = document.createElementNS(ns, 'path');
            jalur.setAttribute('d', 'M8.982 1.566a1.13 1.13 0 0 0-1.96 0L.165 13.233c-.457.778.091 1.767.98 1.767h13.713c.889 0 1.438-.99.98-1.767zM8 5c.535 0 .954.462.9.995l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 5.995A.905.905 0 0 1 8 5m.002 6a1 1 0 1 1 0 2 1 1 0 0 1 0-2');
            ikon.appendChild(jalur);
            pembungkus.appendChild(ikon);
        }

        pembungkus.appendChild(buatElemen('span', '', pesan));
        hasil.appendChild(pembungkus);
    }

    function tampilkanStok(data, varian, namaToko) {
        hasil.innerHTML = '';

        var konten = buatElemen('div', 'stock-result-content');

        var ringkasan = buatElemen('div', 'stock-summary');
        ringkasan.appendChild(buatElemen('span', 'stock-number', String(data.stock)));

        var meta = buatElemen('div', 'stock-meta');
        meta.appendChild(buatElemen('span', 'stock-caption', 'Jumlah stok'));
        meta.appendChild(buatElemen('span', 'stock-context', varian.warna + ', ukuran ' + varian.ukuran + ' di ' + namaToko));
        ringkasan.appendChild(meta);

        var badge = buatElemen('span', 'status-badge status-' + data.status_code, data.status);

        konten.appendChild(ringkasan);
        konten.appendChild(badge);
        hasil.appendChild(konten);
    }

    function perbaruiUkuran() {
        var warnaTerpilih = warnaSelect.value;
        var ukuranTersedia = [];

        daftarVarian.forEach(function (varian) {
            if (varian.warna === warnaTerpilih && ukuranTersedia.indexOf(varian.ukuran) === -1) {
                ukuranTersedia.push(varian.ukuran);
            }
        });

        var ukuranSebelumnya = ukuranSelect.value;
        ukuranSelect.innerHTML = '';

        urutanUkuranAwal.forEach(function (ukuran) {
            if (ukuranTersedia.indexOf(ukuran) !== -1) {
                var opsi = document.createElement('option');
                opsi.value = ukuran;
                opsi.textContent = ukuran;
                ukuranSelect.appendChild(opsi);
            }
        });

        if (ukuranTersedia.indexOf(ukuranSebelumnya) !== -1) {
            ukuranSelect.value = ukuranSebelumnya;
        } else if (ukuranSelect.options.length > 0) {
            ukuranSelect.selectedIndex = 0;
        }
    }

    function cekStok() {
        var warna = warnaSelect.value;
        var ukuran = ukuranSelect.value;
        var idToko = tokoSelect.value;

        var varianTerpilih = null;
        for (var i = 0; i < daftarVarian.length; i++) {
            if (daftarVarian[i].warna === warna && daftarVarian[i].ukuran === ukuran) {
                varianTerpilih = daftarVarian[i];
                break;
            }
        }

        if (!varianTerpilih) {
            nomorPermintaan++;
            if (pengendali) {
                pengendali.abort();
            }
            tampilkanPesan('Varian dengan warna dan ukuran tersebut tidak tersedia.', 'stock-error');
            return;
        }

        var nomor = ++nomorPermintaan;
        if (pengendali) {
            pengendali.abort();
        }
        pengendali = new AbortController();

        tampilkanMemuat();

        var alamat = apiUrl
            + '?id_variant=' + encodeURIComponent(varianTerpilih.id_variant)
            + '&id_store=' + encodeURIComponent(idToko);

        fetch(alamat, {
            headers: { 'Accept': 'application/json' },
            signal: pengendali.signal,
            cache: 'no-store'
        })
            .then(function (respons) {
                if (!respons.ok) {
                    throw new Error('Permintaan gagal');
                }
                return respons.json();
            })
            .then(function (data) {
                if (nomor !== nomorPermintaan) {
                    return;
                }
                if (!data || !data.success) {
                    throw new Error('Respons tidak valid');
                }

                var opsiToko = tokoSelect.options[tokoSelect.selectedIndex];
                var namaToko = opsiToko
                    ? (opsiToko.getAttribute('data-nama') || opsiToko.textContent)
                    : '';

                tampilkanStok(data, varianTerpilih, namaToko);
            })
            .catch(function (galat) {
                if (galat && galat.name === 'AbortError') {
                    return;
                }
                if (nomor !== nomorPermintaan) {
                    return;
                }
                tampilkanPesan('Maaf, stok belum bisa dimuat. Silakan coba lagi.', 'stock-error');
            });
    }

    warnaSelect.addEventListener('change', function () {
        perbaruiUkuran();
        cekStok();
    });
    ukuranSelect.addEventListener('change', cekStok);
    tokoSelect.addEventListener('change', cekStok);

    perbaruiUkuran();
    cekStok();
})();
