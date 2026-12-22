import { query } from '@/lib/db';
import { paramTunggal, urutanKategoriSql } from '@/lib/functions';
import FlashMessage from '@/components/FlashMessage';
import StockForm from '@/components/StockForm';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Kelola Stok',
};

export default async function KelolaStokPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const pesan = paramTunggal(sp.pesan);
  const tipe = /gagal|tidak ditemukan|tidak valid|bermasalah/i.test(pesan) ? 'danger' : 'success';

  let daftarToko = [];
  let idTokoTerpilih = 0;
  let tokoTerpilih = null;
  let daftarVarian = [];

  try {
    const hasilToko = await query('SELECT id_store, nama_toko, lokasi FROM stores ORDER BY id_store');
    daftarToko = hasilToko.rows.map((t) => ({
      id_store: Number(t.id_store),
      nama_toko: t.nama_toko,
      lokasi: t.lokasi,
    }));

    idTokoTerpilih = daftarToko[0]?.id_store || 0;
    const mentah = paramTunggal(sp.toko);
    if (/^\d+$/.test(mentah)) {
      const calon = daftarToko.find((t) => t.id_store === parseInt(mentah, 10));
      if (calon) idTokoTerpilih = calon.id_store;
    }

    tokoTerpilih = daftarToko.find((t) => t.id_store === idTokoTerpilih) || null;

    if (tokoTerpilih) {
      const hasilVarian = await query(
        `SELECT v.id_variant, v.warna, v.ukuran, p.nama_produk, p.kategori,
                COALESCE(i.jumlah_stok, 0) AS jumlah_stok
         FROM product_variants v
         JOIN products p ON p.id_product = v.id_product
         LEFT JOIN inventory i ON i.id_variant = v.id_variant AND i.id_store = ?
         ORDER BY ${urutanKategoriSql('p.kategori')}, p.nama_produk, v.id_variant`,
        [idTokoTerpilih]
      );
      daftarVarian = hasilVarian.rows.map((v) => ({
        id_variant: Number(v.id_variant),
        warna: v.warna,
        ukuran: v.ukuran,
        nama_produk: v.nama_produk,
        kategori: v.kategori,
        jumlah_stok: Number(v.jumlah_stok),
      }));
    }
  } catch (error) {
    console.error('Gagal memuat halaman stok:', error?.message || error);
  }

  return (
    <>
      <div className="admin-heading">
        <div>
          <h1 className="admin-title">Kelola Stok</h1>
          <p className="admin-subtitle">Pilih toko, lalu ubah jumlah stok setiap varian di toko tersebut.</p>
        </div>
      </div>

      <FlashMessage pesan={pesan} tipe={tipe} />

      {daftarToko.length === 0 ? (
        <div className="admin-panel">
          <div className="empty-inline">
            <p className="mb-0">Belum ada data toko yang dapat dikelola.</p>
          </div>
        </div>
      ) : (
        <>
          <div className="stok-filter-panel">
            <form method="get" action="/admin/stok" className="stok-filter-form">
              <div>
                <label htmlFor="pilihTokoStok" className="form-label">Pilih Toko</label>
                <select className="form-select" id="pilihTokoStok" name="toko" defaultValue={String(idTokoTerpilih)}>
                  {daftarToko.map((toko) => (
                    <option value={String(toko.id_store)} key={toko.id_store}>
                      {toko.nama_toko} - {toko.lokasi}
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn btn-outline-hm">Tampilkan Stok</button>
            </form>
          </div>

          {!tokoTerpilih || daftarVarian.length === 0 ? (
            <div className="admin-panel">
              <div className="empty-inline">
                <p className="mb-0">Belum ada varian produk yang dapat diatur stoknya.</p>
              </div>
            </div>
          ) : (
            <StockForm
              key={idTokoTerpilih}
              idStore={idTokoTerpilih}
              namaToko={tokoTerpilih.nama_toko}
              lokasiToko={tokoTerpilih.lokasi}
              daftarVarian={daftarVarian}
            />
          )}
        </>
      )}
    </>
  );
}
