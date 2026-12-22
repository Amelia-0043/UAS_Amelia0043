import { query } from '@/lib/db';
import {
  KATEGORI_PRODUK,
  paramTunggal,
  urutkanUkuran,
} from '@/lib/functions';
import ProductCard from '@/components/ProductCard';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Katalog Produk',
};

export default async function KatalogPage({ searchParams }) {
  const sp = (await searchParams) || {};

  const qMentah = paramTunggal(sp.q).trim();
  const q = qMentah.slice(0, 100);
  let kategori = paramTunggal(sp.kategori).trim();
  let warna = paramTunggal(sp.warna).trim();
  let ukuran = paramTunggal(sp.ukuran).trim();

  let opsiWarna = [];
  let opsiUkuran = [];
  let opsiKategori = [];

  try {
    const hasilWarna = await query('SELECT DISTINCT warna FROM product_variants ORDER BY warna');
    opsiWarna = hasilWarna.rows.map((r) => r.warna);

    const hasilUkuran = await query('SELECT DISTINCT ukuran FROM product_variants');
    opsiUkuran = urutkanUkuran(hasilUkuran.rows.map((r) => r.ukuran));

    const hasilKategori = await query('SELECT DISTINCT kategori FROM products');
    const kategoriTersedia = new Set(hasilKategori.rows.map((r) => r.kategori));
    opsiKategori = KATEGORI_PRODUK.filter((k) => kategoriTersedia.has(k));
  } catch (error) {
    console.error('Gagal memuat pilihan filter:', error?.message || error);
  }

  if (!opsiKategori.includes(kategori)) kategori = '';
  if (!opsiWarna.includes(warna)) warna = '';
  if (!opsiUkuran.includes(ukuran)) ukuran = '';

  const adaFilter = Boolean(q || kategori || warna || ukuran);

  const where = [];
  const params = [];

  if (q) {
    where.push("p.nama_produk LIKE ? ESCAPE '\\'");
    params.push('%' + q.replace(/[\\%_]/g, '\\$&') + '%');
  }
  if (kategori) {
    where.push('p.kategori = ?');
    params.push(kategori);
  }
  if (warna || ukuran) {
    let kondisi = 'v.id_product = p.id_product';
    if (warna) {
      kondisi += ' AND v.warna = ?';
      params.push(warna);
    }
    if (ukuran) {
      kondisi += ' AND v.ukuran = ?';
      params.push(ukuran);
    }
    where.push(`EXISTS (SELECT 1 FROM product_variants v WHERE ${kondisi})`);
  }

  let daftarProduk = [];
  const varianPerProduk = {};

  try {
    let sql = `SELECT p.id_product, p.nama_produk, p.kategori, p.deskripsi, p.harga, p.gambar
               FROM products p`;
    if (where.length > 0) sql += ' WHERE ' + where.join(' AND ');
    sql += ' ORDER BY p.id_product ASC';

    const hasilProduk = await query(sql, params);
    daftarProduk = hasilProduk.rows;

    if (daftarProduk.length > 0) {
      const ids = daftarProduk.map((p) => Number(p.id_product));
      const placeholders = ids.map(() => '?').join(', ');
      const hasilVarian = await query(
        `SELECT id_product, warna, ukuran FROM product_variants
         WHERE id_product IN (${placeholders})
         ORDER BY id_product, id_variant`,
        ids
      );

      for (const varian of hasilVarian.rows) {
        const pid = String(varian.id_product);
        if (!varianPerProduk[pid]) varianPerProduk[pid] = { warna: [], ukuran: [] };
        if (!varianPerProduk[pid].warna.includes(varian.warna)) varianPerProduk[pid].warna.push(varian.warna);
        varianPerProduk[pid].ukuran.push(varian.ukuran);
      }
    }
  } catch (error) {
    console.error('Gagal memuat katalog:', error?.message || error);
  }

  return (
    <section className="catalog-section">
      <div className="container">
        <h1 className="catalog-title">Katalog Produk</h1>
        <p className="catalog-subtitle">
          Jelajahi koleksi atasan, bawahan, outer, dan tas. Cari berdasarkan nama atau saring sesuai kategori, warna, dan ukuran.
        </p>

        <form className="filter-panel" method="get" action="/" role="search" aria-label="Cari dan filter produk">
          <div className="row g-3 align-items-end">
            <div className="col-12 col-lg-4">
              <label htmlFor="cari" className="form-label">Cari nama produk</label>
              <div className="search-wrap">
                <svg className="search-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                  <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001q.044.06.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1 1 0 0 0-.115-.1zM12 6.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0" />
                </svg>
                <input
                  type="search"
                  className="form-control"
                  id="cari"
                  name="q"
                  defaultValue={q}
                  maxLength={100}
                  placeholder="Contoh: kemeja, chino, tas"
                  autoComplete="off"
                />
              </div>
            </div>

            <div className="col-6 col-md-3 col-lg-2">
              <label htmlFor="filterKategori" className="form-label">Kategori</label>
              <select className="form-select" id="filterKategori" name="kategori" defaultValue={kategori}>
                <option value="">Semua Kategori</option>
                {opsiKategori.map((opsi) => (
                  <option value={opsi} key={opsi}>{opsi}</option>
                ))}
              </select>
            </div>

            <div className="col-6 col-md-3 col-lg-2">
              <label htmlFor="filterWarna" className="form-label">Warna</label>
              <select className="form-select" id="filterWarna" name="warna" defaultValue={warna}>
                <option value="">Semua Warna</option>
                {opsiWarna.map((opsi) => (
                  <option value={opsi} key={opsi}>{opsi}</option>
                ))}
              </select>
            </div>

            <div className="col-6 col-md-3 col-lg-2">
              <label htmlFor="filterUkuran" className="form-label">Ukuran</label>
              <select className="form-select" id="filterUkuran" name="ukuran" defaultValue={ukuran}>
                <option value="">Semua Ukuran</option>
                {opsiUkuran.map((opsi) => (
                  <option value={opsi} key={opsi}>{opsi}</option>
                ))}
              </select>
            </div>

            <div className="col-12 col-md-3 col-lg-2">
              <div className="filter-actions">
                <button type="submit" className="btn btn-hm">Terapkan</button>
                <a className="btn btn-outline-hm" href="/">Reset</a>
              </div>
            </div>
          </div>
        </form>

        <div className="catalog-toolbar">
          <p className="catalog-count">
            Menampilkan <strong>{daftarProduk.length}</strong> produk{adaFilter ? ' sesuai filter' : ''}
          </p>
          {daftarProduk.length > 0 && (
            <p className="catalog-tip">Klik produk untuk melihat detail dan cek stok.</p>
          )}
        </div>

        {daftarProduk.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-icon" aria-hidden="true">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor">
                <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001q.044.06.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1 1 0 0 0-.115-.1zM12 6.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0" />
              </svg>
            </span>
            <h2>Produk tidak ditemukan</h2>
            <p>
              {adaFilter
                ? 'Tidak ada produk yang cocok dengan pencarian atau filter Anda. Coba kata kunci lain, longgarkan filter, atau reset pencarian.'
                : 'Belum ada produk yang dapat ditampilkan di katalog.'}
            </p>
            {adaFilter && <a className="btn btn-hm" href="/">Reset Filter</a>}
          </div>
        ) : (
          <div className="row g-4">
            {daftarProduk.map((produk) => {
              const pid = String(produk.id_product);
              return (
                <div className="col-12 col-sm-6 col-lg-4 col-xl-3" key={pid}>
                  <ProductCard
                    produk={produk}
                    warnaList={varianPerProduk[pid]?.warna || []}
                    ukuranList={urutkanUkuran(varianPerProduk[pid]?.ukuran || [])}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
