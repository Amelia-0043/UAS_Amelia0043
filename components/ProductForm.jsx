'use client';

import Link from 'next/link';
import { useRef, useState, useTransition } from 'react';
import { simpanProdukAction } from '@/app/admin/actions';
import { KATEGORI_PRODUK, gambarUrl } from '@/lib/functions';

export default function ProductForm({ modeUbah, idProduk, awal, awalVarian }) {
  const [nama, setNama] = useState(awal.nama_produk || '');
  const [kategori, setKategori] = useState(awal.kategori || '');
  const [harga, setHarga] = useState(String(awal.harga ?? ''));
  const [deskripsi, setDeskripsi] = useState(awal.deskripsi || '');
  const [varian, setVarian] = useState(
    awalVarian.length > 0 ? awalVarian.map((v) => ({ warna: v.warna, ukuran: v.ukuran })) : [{ warna: '', ukuran: '' }]
  );
  const [errors, setErrors] = useState([]);
  const [namaFile, setNamaFile] = useState('');
  const [preview, setPreview] = useState(gambarUrl(awal.gambar || '/assets/img/products/placeholder.svg'));
  const [pending, startTransition] = useTransition();
  const formRef = useRef(null);
  const objectUrlRef = useRef(null);

  const ubahVarian = (indeks, kolom, nilai) => {
    setVarian((daftar) => daftar.map((baris, i) => (i === indeks ? { ...baris, [kolom]: nilai } : baris)));
  };

  const tambahVarian = () => {
    setVarian((daftar) => [...daftar, { warna: '', ukuran: '' }]);
  };

  const hapusVarian = (indeks) => {
    setVarian((daftar) => {
      if (daftar.length > 1) {
        return daftar.filter((_, i) => i !== indeks);
      }
      return [{ warna: '', ukuran: '' }];
    });
  };

  const pilihGambar = (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      setNamaFile('');
      return;
    }
    setNamaFile(file.name);
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    setPreview(url);
  };

  const kirim = (event) => {
    event.preventDefault();
    if (pending) return;

    setErrors([]);
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      try {
        const hasil = await simpanProdukAction(formData);
        if (hasil?.errors?.length) {
          setErrors(hasil.errors);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } catch (error) {
        if (error?.digest && String(error.digest).startsWith('NEXT_REDIRECT')) {
          throw error;
        }
        setErrors(['Produk gagal disimpan. Silakan coba lagi.']);
      }
    });
  };

  return (
    <>
      <div className="admin-heading">
        <div>
          <h1 className="admin-title">{modeUbah ? 'Ubah Produk' : 'Tambah Produk'}</h1>
          <p className="admin-subtitle">
            {modeUbah
              ? 'Perbarui informasi produk, varian, atau gambar produk.'
              : 'Lengkapi informasi produk, varian warna dan ukuran, serta gambar.'}
          </p>
        </div>
        <Link className="btn btn-outline-hm" href="/admin/produk">Kembali ke Daftar</Link>
      </div>

      {errors.length > 0 && (
        <div className="alert alert-danger admin-alert" role="alert">
          <p className="fw-semibold mb-1">Periksa kembali isian berikut:</p>
          <ul className="mb-0 ps-3">
            {errors.map((pesan, i) => (
              <li key={i}>{pesan}</li>
            ))}
          </ul>
        </div>
      )}

      <form ref={formRef} method="post" action="/admin/actions" encType="multipart/form-data" className="admin-form" onSubmit={kirim}>
        <input type="hidden" name="id_product" value={modeUbah ? idProduk : 0} />

        <div className="row g-4">
          <div className="col-lg-8">
            <div className="admin-panel h-100">
              <div className="admin-panel-header">
                <div>
                  <h2 className="admin-panel-title">Informasi Produk</h2>
                </div>
              </div>
              <div className="admin-panel-body">
                <div className="mb-3">
                  <label htmlFor="nama_produk" className="form-label">Nama Produk</label>
                  <input
                    type="text"
                    className="form-control"
                    id="nama_produk"
                    name="nama_produk"
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    maxLength={120}
                    placeholder="Contoh: Kemeja Oxford Lengan Panjang"
                    required
                  />
                </div>

                <div className="row g-3 mb-3">
                  <div className="col-md-6">
                    <label htmlFor="kategori" className="form-label">Kategori</label>
                    <select
                      className="form-select"
                      id="kategori"
                      name="kategori"
                      value={kategori}
                      onChange={(e) => setKategori(e.target.value)}
                      required
                    >
                      <option value="">Pilih Kategori</option>
                      {KATEGORI_PRODUK.map((opsi) => (
                        <option value={opsi} key={opsi}>{opsi}</option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-6">
                    <label htmlFor="harga" className="form-label">Harga (Rupiah)</label>
                    <input
                      type="number"
                      className="form-control"
                      id="harga"
                      name="harga"
                      value={harga}
                      onChange={(e) => setHarga(e.target.value)}
                      min="0"
                      max="1000000000"
                      step="1"
                      inputMode="numeric"
                      placeholder="Contoh: 189000"
                      required
                    />
                    <div className="form-text">Masukkan angka tanpa titik, contoh: 189000.</div>
                  </div>
                </div>

                <div>
                  <label htmlFor="deskripsi" className="form-label">Deskripsi</label>
                  <textarea
                    className="form-control"
                    id="deskripsi"
                    name="deskripsi"
                    rows={5}
                    maxLength={2000}
                    value={deskripsi}
                    onChange={(e) => setDeskripsi(e.target.value)}
                    placeholder="Jelaskan bahan, potongan, dan kegunaan produk."
                    required
                  ></textarea>
                  <div className="form-text">Maksimal 2000 karakter.</div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-lg-4">
            <div className="admin-panel h-100">
              <div className="admin-panel-header">
                <div>
                  <h2 className="admin-panel-title">Gambar Produk</h2>
                </div>
              </div>
              <div className="admin-panel-body">
                <div className="gambar-preview-wrap">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="gambar-preview" src={preview} alt="Pratinjau gambar produk" width="180" height="225" />
                </div>

                <div className="file-picker">
                  <input
                    type="file"
                    className="file-picker-input"
                    id="gambar"
                    name="gambar"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    aria-describedby="bantuanGambar"
                    onChange={pilihGambar}
                  />
                  <label htmlFor="gambar" className="btn btn-outline-hm file-picker-btn">Pilih Gambar</label>
                </div>
                <p className="file-picker-name" id="namaFileGambar" aria-live="polite">
                  {namaFile ? `File dipilih: ${namaFile}` : 'Belum ada file dipilih'}
                </p>
                <div className="form-text" id="bantuanGambar">
                  Opsional. Format JPG, PNG, atau WebP, maksimal 2 MB.{' '}
                  {modeUbah
                    ? 'Kosongkan jika tidak ingin mengganti gambar.'
                    : 'Jika tidak diunggah, gambar placeholder akan dipakai.'}
                </div>
              </div>
            </div>
          </div>

          <div className="col-12">
            <div className="admin-panel">
              <div className="admin-panel-header">
                <div>
                  <h2 className="admin-panel-title">Varian Warna &amp; Ukuran</h2>
                  <p className="admin-panel-hint">
                    Tambahkan kombinasi warna dan ukuran. Contoh: Putih + M, Putih + L.{' '}
                    {modeUbah
                      ? 'Varian yang sudah ada akan mempertahankan stoknya. Varian baru memiliki stok 0 di semua toko.'
                      : 'Setiap varian baru memiliki stok 0 di semua toko dan dapat diatur di menu Kelola Stok.'}
                  </p>
                </div>
              </div>
              <div className="admin-panel-body">
                <div className="varian-head" aria-hidden="true">
                  <span>Warna</span>
                  <span>Ukuran</span>
                  <span></span>
                </div>

                <div id="daftarVarian">
                  {varian.map((baris, indeks) => (
                    <div className="varian-row" key={indeks}>
                      <input
                        type="text"
                        className="form-control"
                        name="varian_warna"
                        value={baris.warna}
                        onChange={(e) => ubahVarian(indeks, 'warna', e.target.value)}
                        maxLength={50}
                        placeholder="Contoh: Putih"
                        aria-label="Warna varian"
                        required
                      />
                      <input
                        type="text"
                        className="form-control"
                        name="varian_ukuran"
                        value={baris.ukuran}
                        onChange={(e) => ubahVarian(indeks, 'ukuran', e.target.value)}
                        maxLength={20}
                        placeholder="Contoh: M"
                        aria-label="Ukuran varian"
                        required
                      />
                      <button
                        type="button"
                        className="btn btn-outline-hm btn-hapus-varian"
                        aria-label="Hapus baris varian"
                        title="Hapus varian"
                        onClick={() => hapusVarian(indeks)}
                      >
                        <svg className="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                          <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0z" />
                          <path d="M14.5 3a.5.5 0 0 1-.5.5h-1.5v9.5a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 3.5 13V3.5H2a.5.5 0 0 1 0-1h3.5V2A1.5 1.5 0 0 1 7 1h2a1.5 1.5 0 0 1 1.5 1.5v.5H14a.5.5 0 0 1 .5.5M5 3.5h6V2a.5.5 0 0 0-.5-.5h-2A.5.5 0 0 0 8 2zm-1.5 0v9.5a.5.5 0 0 0 .5.5h6a.5.5 0 0 0 .5-.5V3.5z" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>

                <button type="button" className="btn btn-outline-hm mt-2" id="tambahVarian" onClick={tambahVarian}>
                  <svg className="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                    <path d="M8 2a.5.5 0 0 1 .5.5v5h5a.5.5 0 0 1 0 1h-5v5a.5.5 0 0 1-1 0v-5h-5a.5.5 0 0 1 0-1h5v-5A.5.5 0 0 1 8 2" />
                  </svg>
                  Tambah Varian
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="form-actions">
          <Link className="btn btn-outline-hm" href="/admin/produk">Batal</Link>
          <button type="submit" className="btn btn-hm" disabled={pending}>
            {pending ? 'Menyimpan...' : modeUbah ? 'Simpan Perubahan' : 'Simpan Produk'}
          </button>
        </div>
      </form>
    </>
  );
}
