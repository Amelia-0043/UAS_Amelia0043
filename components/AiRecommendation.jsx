'use client';

import { useRef, useState } from 'react';
import { GAYA_REKOMENDASI, TUJUAN_REKOMENDASI, gambarUrl } from '@/lib/functions';

function buatGalatApi(pesan) {
  const galat = new Error(pesan);
  galat.dariApi = true;
  return galat;
}

export default function AiRecommendation({ idProduk }) {
  const [gaya, setGaya] = useState('');
  const [tujuan, setTujuan] = useState('');
  const [status, setStatus] = useState({ tipe: 'idle', pesan: '' });
  const [hasil, setHasil] = useState(null);
  const [sedangProses, setSedangProses] = useState(false);
  const nomorPermintaan = useRef(0);

  const kirimRekomendasi = async (event) => {
    event.preventDefault();
    if (sedangProses) return;

    if (!gaya || !tujuan) {
      setStatus({ tipe: 'error', pesan: 'Silakan pilih gaya dan tujuan terlebih dahulu.' });
      setHasil(null);
      return;
    }

    const nomor = ++nomorPermintaan.current;
    setSedangProses(true);
    setHasil(null);
    setStatus({ tipe: 'loading', pesan: '' });

    try {
      const respons = await fetch('/api/rekomendasi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ id_product: idProduk, gaya, tujuan }),
        cache: 'no-store',
      });

      const teks = await respons.text();
      let json = null;
      try {
        json = JSON.parse(teks);
      } catch {
        json = null;
      }

      if (!json || json.success !== true || !json.data) {
        const pesan = (json && typeof json.message === 'string' && json.message.trim())
          ? json.message
          : 'Maaf, rekomendasi AI belum bisa dibuat. Silakan coba lagi.';
        throw buatGalatApi(pesan);
      }

      const items = Array.isArray(json.data.items) ? json.data.items : [];
      if (!items.length) {
        throw buatGalatApi('Maaf, rekomendasi AI belum bisa ditampilkan. Silakan coba lagi.');
      }

      if (nomor !== nomorPermintaan.current) return;
      setHasil({ items, penjelasan: json.data.penjelasan || '' });
      setStatus({ tipe: 'idle', pesan: '' });
    } catch (galat) {
      if (nomor !== nomorPermintaan.current) return;
      const pesan = galat?.dariApi
        ? galat.message
        : 'Maaf, rekomendasi AI belum bisa dibuat karena koneksi atau layanan sedang bermasalah. Silakan coba lagi.';
      setHasil(null);
      setStatus({ tipe: 'error', pesan });
    } finally {
      if (nomor === nomorPermintaan.current) {
        setSedangProses(false);
      }
    }
  };

  const memuat = status.tipe === 'loading';
  const galat = status.tipe === 'error';

  return (
    <section className="ai-panel" id="rekomendasiAi" aria-labelledby="judulRekomendasi" aria-busy={memuat ? 'true' : undefined}>
      <div className="ai-header">
        <span className="ai-icon" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor">
            <path d="M7.657 6.247c.11-.33.576-.33.686 0l.645 1.937a2.87 2.87 0 0 0 1.829 1.828l1.936.645c.33.11.33.576 0 .686l-1.937.645a2.87 2.87 0 0 0-1.828 1.829l-.645 1.936a.361.361 0 0 1-.686 0l-.645-1.937a2.87 2.87 0 0 0-1.828-1.828l-1.937-.645a.361.361 0 0 1 0-.686l1.937-.645a2.87 2.87 0 0 0 1.828-1.828zM3.794 1.148a.217.217 0 0 1 .412 0l.387 1.162c.173.518.579.924 1.097 1.097l1.162.387a.217.217 0 0 1 0 .412l-1.162.387A1.73 1.73 0 0 0 4.593 5.69l-.387 1.162a.217.217 0 0 1-.412 0L3.407 5.69A1.73 1.73 0 0 0 2.31 4.593l-1.162-.387a.217.217 0 0 1 0-.412l1.162-.387A1.73 1.73 0 0 0 3.407 2.31zM10.863.099a.145.145 0 0 1 .274 0l.258.774c.115.346.386.617.732.732l.774.258a.145.145 0 0 1 0 .274l-.774.258a1.16 1.16 0 0 0-.732.732l-.258.774a.145.145 0 0 1-.274 0l-.258-.774a1.16 1.16 0 0 0-.732-.732L9.1 2.137a.145.145 0 0 1 0-.274l.774-.258c.346-.115.617-.386.732-.732z" />
          </svg>
        </span>
        <div>
          <h2 className="ai-title" id="judulRekomendasi">Rekomendasi Outfit AI</h2>
          <p className="ai-subtitle">
            Pilih gaya dan tujuan, lalu AI akan memilihkan produk pelengkap yang cocok untuk dipadukan.
          </p>
        </div>
      </div>

      <form id="formRekomendasi" className="ai-form" onSubmit={kirimRekomendasi} noValidate={false}>
        <div className="row g-3 align-items-end">
          <div className="col-12 col-md-4">
            <label htmlFor="gayaRekomendasi" className="form-label">Gaya</label>
            <select
              className="form-select"
              id="gayaRekomendasi"
              name="gaya"
              value={gaya}
              onChange={(e) => setGaya(e.target.value)}
              required
            >
              <option value="" disabled>Pilih gaya</option>
              {GAYA_REKOMENDASI.map((opsi) => (
                <option value={opsi} key={opsi}>{opsi}</option>
              ))}
            </select>
          </div>

          <div className="col-12 col-md-4">
            <label htmlFor="tujuanRekomendasi" className="form-label">Tujuan</label>
            <select
              className="form-select"
              id="tujuanRekomendasi"
              name="tujuan"
              value={tujuan}
              onChange={(e) => setTujuan(e.target.value)}
              required
            >
              <option value="" disabled>Pilih tujuan</option>
              {TUJUAN_REKOMENDASI.map((opsi) => (
                <option value={opsi} key={opsi}>{opsi}</option>
              ))}
            </select>
          </div>

          <div className="col-12 col-md-4">
            <button type="submit" className="btn btn-hm w-100" id="tombolRekomendasi" disabled={sedangProses}>
              {sedangProses ? 'Memproses...' : 'Buat Rekomendasi'}
            </button>
          </div>
        </div>
      </form>

      <div
        className={`ai-message ${memuat ? 'ai-message-loading' : ''} ${galat ? 'ai-message-error' : ''}`}
        id="statusRekomendasi"
        role={galat ? 'alert' : 'status'}
        aria-live="polite"
        hidden={!memuat && !galat}
      >
        {memuat && (
          <>
            <span className="spinner-border spinner-border-sm spinner-hm" aria-hidden="true"></span>
            <span>AI sedang menyusun rekomendasi outfit...</span>
          </>
        )}
        {galat && (
          <>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M8.982 1.566a1.13 1.13 0 0 0-1.96 0L.165 13.233c-.457.778.091 1.767.98 1.767h13.713c.889 0 1.438-.99.98-1.767zM8 5c.535 0 .954.462.9.995l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 5.995A.905.905 0 0 1 8 5m.002 6a1 1 0 1 1 0 2 1 1 0 0 1 0-2" />
            </svg>
            <span>{status.pesan}</span>
          </>
        )}
      </div>

      <div className="ai-result" id="hasilRekomendasi" hidden={!hasil}>
        {hasil && (
          <>
            <p className="ai-penjelasan" id="penjelasanRekomendasi">{hasil.penjelasan}</p>
            <div className="ai-grid" id="daftarItemRekomendasi" data-jumlah={String(Math.min(hasil.items.length, 4))}>
              {hasil.items.map((item) => (
                <article className="ai-card" key={item.id_product}>
                  <a className="ai-card-link" href={`/produk/${item.id_product}`}>
                    <div className="ai-card-thumb">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={gambarUrl(item.gambar)}
                        alt={`Gambar produk ${item.nama_produk}`}
                        width="600"
                        height="750"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <div className="ai-card-body">
                      <div className="product-category">{item.kategori}</div>
                      <h3 className="ai-card-title">{item.nama_produk}</h3>
                      <div className="ai-card-price">{item.harga_format}</div>
                      <p className="ai-card-reason">
                        <span className="ai-reason-label">Alasan: </span>
                        {item.alasan}
                      </p>
                      <span className="ai-card-cta">
                        Lihat Detail <span className="ai-card-arrow" aria-hidden="true">→</span>
                      </span>
                    </div>
                  </a>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
