'use client';

import { useState, useTransition } from 'react';
import { simpanStokAction } from '@/app/admin/actions';

export default function StockForm({ idStore, namaToko, lokasiToko, daftarVarian }) {
  const [nilai, setNilai] = useState(() => {
    const awal = {};
    for (const varian of daftarVarian) {
      awal[String(varian.id_variant)] = String(varian.jumlah_stok ?? 0);
    }
    return awal;
  });
  const [errors, setErrors] = useState([]);
  const [pending, startTransition] = useTransition();

  const ubahNilai = (id, value) => {
    setNilai((lama) => ({ ...lama, [String(id)]: value }));
  };

  const kirim = (event) => {
    event.preventDefault();
    if (pending) return;
    setErrors([]);
    startTransition(async () => {
      try {
        const hasil = await simpanStokAction({ id_store: idStore, stok: nilai });
        if (hasil?.errors?.length) {
          setErrors(hasil.errors);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } catch (error) {
        if (error?.digest && String(error.digest).startsWith('NEXT_REDIRECT')) {
          throw error;
        }
        setErrors(['Stok gagal disimpan. Silakan coba lagi.']);
      }
    });
  };

  return (
    <>
      {errors.length > 0 && (
        <div className="alert alert-danger admin-alert" role="alert">
          <p className="fw-semibold mb-1">Stok belum disimpan. Periksa kembali isian berikut:</p>
          <ul className="mb-0 ps-3">
            {errors.map((pesan, i) => (
              <li key={i}>{pesan}</li>
            ))}
          </ul>
        </div>
      )}

      <form method="post" action="/admin/stok" className="admin-form" onSubmit={kirim}>
        <div className="admin-panel">
          <div className="admin-panel-header stok-panel-header">
            <div>
              <h2 className="admin-panel-title">Stok {namaToko}</h2>
              <p className="admin-panel-hint">
                {lokasiToko} &middot; {daftarVarian.length} varian. Perubahan hanya berlaku untuk toko ini.
              </p>
            </div>
            <button type="submit" className="btn btn-hm" disabled={pending}>
              {pending ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>

          <p className="table-scroll-hint d-md-none">Geser tabel ke samping bila kolom stok terpotong.</p>
          <div className="table-responsive stock-table-wrap" tabIndex={0} role="region" aria-label="Tabel stok varian di toko terpilih">
            <table className="table table-admin stock-table align-middle">
              <thead>
                <tr>
                  <th scope="col">Produk</th>
                  <th scope="col">Warna</th>
                  <th scope="col">Ukuran</th>
                  <th scope="col" className="text-end">Jumlah Stok</th>
                </tr>
              </thead>
              <tbody>
                {daftarVarian.map((varian) => {
                  const id = Number(varian.id_variant);
                  return (
                    <tr key={id}>
                      <td>
                        <span className="fw-semibold">{varian.nama_produk}</span>
                        <div className="cell-note">{varian.kategori}</div>
                      </td>
                      <td>{varian.warna}</td>
                      <td>{varian.ukuran}</td>
                      <td className="text-end">
                        <input
                          type="number"
                          className="form-control stok-input"
                          name={`stok_${id}`}
                          value={nilai[String(id)] ?? ''}
                          onChange={(e) => ubahNilai(id, e.target.value)}
                          min="0"
                          max="1000000"
                          step="1"
                          inputMode="numeric"
                          aria-label={`Stok ${varian.nama_produk}, ${varian.warna}, ukuran ${varian.ukuran}`}
                          required
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="admin-panel-footer stok-panel-footer">
            <span className="cell-note">Nilai stok harus berupa angka bulat 0 sampai 1.000.000.</span>
            <button type="submit" className="btn btn-hm" disabled={pending}>
              {pending ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </div>
      </form>
    </>
  );
}
