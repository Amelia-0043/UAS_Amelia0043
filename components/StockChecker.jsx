'use client';

import { useEffect, useMemo, useState } from 'react';
import { urutkanUkuran } from '@/lib/functions';

export default function StockChecker({ varian, toko }) {
  const daftarWarna = useMemo(
    () => Array.from(new Set(varian.map((v) => v.warna))),
    [varian]
  );

  const ukuranUntukWarna = (warna) =>
    urutkanUkuran(varian.filter((v) => v.warna === warna).map((v) => v.ukuran));

  const [warna, setWarna] = useState(daftarWarna[0] || '');
  const [ukuran, setUkuran] = useState(() => ukuranUntukWarna(daftarWarna[0] || '')[0] || '');
  const [idToko, setIdToko] = useState(String(toko[0]?.id_store ?? ''));
  const [hasil, setHasil] = useState({ tipe: 'idle', pesan: '', data: null });

  const opsiUkuran = ukuranUntukWarna(warna);

  useEffect(() => {
    const varianTerpilih = varian.find((v) => v.warna === warna && v.ukuran === ukuran);
    if (!varianTerpilih || !idToko) {
      setHasil({ tipe: 'error', pesan: 'Varian dengan warna dan ukuran tersebut tidak tersedia.', data: null });
      return undefined;
    }

    const pengendali = new AbortController();
    setHasil({ tipe: 'loading', pesan: '', data: null });

    const alamat = `/api/stok?id_variant=${encodeURIComponent(varianTerpilih.id_variant)}&id_store=${encodeURIComponent(idToko)}`;

    fetch(alamat, { headers: { Accept: 'application/json' }, cache: 'no-store', signal: pengendali.signal })
      .then(async (respons) => {
        const data = await respons.json().catch(() => null);
        if (!respons.ok || !data || data.success !== true) {
          throw new Error((data && data.message) || 'Permintaan gagal');
        }
        return data;
      })
      .then((data) => {
        setHasil({ tipe: 'sukses', pesan: '', data: { ...data, varian: varianTerpilih } });
      })
      .catch((galat) => {
        if (galat?.name === 'AbortError') return;
        setHasil({
          tipe: 'error',
          pesan: 'Maaf, stok belum bisa dimuat. Silakan coba lagi.',
          data: null,
        });
      });

    return () => pengendali.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [warna, ukuran, idToko, varian]);

  const gantiWarna = (nilai) => {
    setWarna(nilai);
    const opsi = ukuranUntukWarna(nilai);
    setUkuran(opsi.includes(ukuran) ? ukuran : (opsi[0] || ''));
  };

  if (!varian.length || !toko.length) {
    return (
      <section className="stock-panel" id="cekStok" aria-labelledby="judulCekStok">
        <h2 className="stock-panel-title" id="judulCekStok">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d="M8 16s6-5.686 6-10A6 6 0 0 0 2 6c0 4.314 6 10 6 10m0-7a3 3 0 1 1 0-6 3 3 0 0 1 0 6" />
          </svg>
          Cek Stok
        </h2>
        <p className="stock-panel-hint" id="petunjukStok">Pilih warna, ukuran, dan toko untuk melihat ketersediaan stok.</p>
        <div className="stock-result">
          <p className="stock-placeholder mb-0">Stok produk ini belum tersedia untuk dicek.</p>
        </div>
      </section>
    );
  }

  const tokoTerpilih = toko.find((t) => String(t.id_store) === idToko);
  const namaToko = tokoTerpilih?.nama_toko || '';

  return (
    <section className="stock-panel" id="cekStok" aria-labelledby="judulCekStok">
      <h2 className="stock-panel-title" id="judulCekStok">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d="M8 16s6-5.686 6-10A6 6 0 0 0 2 6c0 4.314 6 10 6 10m0-7a3 3 0 1 1 0-6 3 3 0 0 1 0 6" />
        </svg>
        Cek Stok
      </h2>
      <p className="stock-panel-hint" id="petunjukStok">Pilih warna, ukuran, dan toko untuk melihat ketersediaan stok.</p>

      <div className="row g-3">
        <div className="col-6">
          <label htmlFor="pilihWarna" className="form-label">Warna</label>
          <select
            className="form-select"
            id="pilihWarna"
            value={warna}
            onChange={(e) => gantiWarna(e.target.value)}
            aria-describedby="petunjukStok"
          >
            {daftarWarna.map((w) => (
              <option value={w} key={w}>{w}</option>
            ))}
          </select>
        </div>

        <div className="col-6">
          <label htmlFor="pilihUkuran" className="form-label">Ukuran</label>
          <select
            className="form-select"
            id="pilihUkuran"
            value={ukuran}
            onChange={(e) => setUkuran(e.target.value)}
            aria-describedby="petunjukStok"
          >
            {opsiUkuran.map((u) => (
              <option value={u} key={u}>{u}</option>
            ))}
          </select>
        </div>

        <div className="col-12">
          <label htmlFor="pilihToko" className="form-label">Toko</label>
          <select
            className="form-select"
            id="pilihToko"
            value={idToko}
            onChange={(e) => setIdToko(e.target.value)}
            aria-describedby="petunjukStok"
          >
            {toko.map((t) => (
              <option value={String(t.id_store)} key={t.id_store}>
                {t.nama_toko} - {t.lokasi}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="stock-result" id="hasilStok" role="status" aria-live="polite" aria-atomic="true">
        {hasil.tipe === 'idle' && (
          <p className="stock-placeholder mb-0">Pilih warna, ukuran, dan toko untuk melihat jumlah stok.</p>
        )}

        {hasil.tipe === 'loading' && (
          <div className="stock-loading">
            <span className="spinner-border spinner-border-sm spinner-hm" aria-hidden="true"></span>
            <span>Memeriksa stok...</span>
          </div>
        )}

        {hasil.tipe === 'error' && (
          <div className="stock-error">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M8.982 1.566a1.13 1.13 0 0 0-1.96 0L.165 13.233c-.457.778.091 1.767.98 1.767h13.713c.889 0 1.438-.99.98-1.767zM8 5c.535 0 .954.462.9.995l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 5.995A.905.905 0 0 1 8 5m.002 6a1 1 0 1 1 0 2 1 1 0 0 1 0-2" />
            </svg>
            <span>{hasil.pesan}</span>
          </div>
        )}

        {hasil.tipe === 'sukses' && hasil.data && (
          <div className="stock-result-content">
            <div className="stock-summary">
              <span className="stock-number">{hasil.data.stock}</span>
              <div className="stock-meta">
                <span className="stock-caption">Jumlah stok</span>
                <span className="stock-context">
                  {hasil.data.varian.warna}, ukuran {hasil.data.varian.ukuran} di {namaToko}
                </span>
              </div>
            </div>
            <span className={`status-badge status-${hasil.data.status_code}`}>{hasil.data.status}</span>
          </div>
        )}
      </div>
    </section>
  );
}
