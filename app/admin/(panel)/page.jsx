import { query } from '@/lib/db';
import { BATAS_TOTAL_STOK_MENIPIS, formatAngka, paramTunggal } from '@/lib/functions';
import FlashMessage from '@/components/FlashMessage';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Dashboard Admin',
};

export default async function DashboardPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const pesan = paramTunggal(sp.pesan);
  const tipe = /gagal|tidak ditemukan|tidak valid|bermasalah/i.test(pesan) ? 'danger' : 'success';

  let jumlahProduk = 0;
  let totalStok = 0;
  let stokMenipis = [];

  try {
    const hasilProduk = await query('SELECT COUNT(*) AS jumlah FROM products');
    jumlahProduk = Number(hasilProduk.rows[0]?.jumlah ?? 0);

    const hasilStok = await query('SELECT COALESCE(SUM(jumlah_stok), 0) AS total FROM inventory');
    totalStok = Number(hasilStok.rows[0]?.total ?? 0);

    const hasilMenipis = await query(
      `SELECT p.id_product, p.nama_produk, p.kategori,
              COALESCE(SUM(i.jumlah_stok), 0) AS total_stok,
              COALESCE(SUM(CASE WHEN i.jumlah_stok = 0 THEN 1 ELSE 0 END), 0) AS lokasi_habis,
              COALESCE(SUM(CASE WHEN i.jumlah_stok BETWEEN 1 AND 5 THEN 1 ELSE 0 END), 0) AS lokasi_terbatas
       FROM products p
       LEFT JOIN product_variants v ON v.id_product = p.id_product
       LEFT JOIN inventory i ON i.id_variant = v.id_variant
       GROUP BY p.id_product, p.nama_produk, p.kategori
       HAVING COALESCE(SUM(i.jumlah_stok), 0) <= ?
       ORDER BY total_stok ASC, p.nama_produk ASC`,
      [BATAS_TOTAL_STOK_MENIPIS]
    );
    stokMenipis = hasilMenipis.rows;
  } catch (error) {
    console.error('Gagal memuat dashboard:', error?.message || error);
  }

  return (
    <>
      <div className="admin-heading">
        <div>
          <h1 className="admin-title">Dashboard</h1>
          <p className="admin-subtitle">Ringkasan produk dan stok di semua toko.</p>
        </div>
      </div>

      <FlashMessage pesan={pesan} tipe={tipe} />

      <div className="row g-4 mb-4">
        <div className="col-md-6">
          <div className="stat-card">
            <span className="stat-icon" aria-hidden="true">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8.186 1.113a.5.5 0 0 0-.372 0L1.846 3.5 8 5.961 14.154 3.5zM15 4.239l-6.5 2.6v7.922l6.5-2.6V4.24zM7.5 14.762V6.838L1 4.239v7.923zM7.443.184a1.5 1.5 0 0 1 1.114 0l7.129 2.852A.5.5 0 0 1 16 3.5v8.662a1 1 0 0 1-.629.928l-7.185 2.874a.5.5 0 0 1-.372 0L.63 13.09a1 1 0 0 1-.63-.928V3.5a.5.5 0 0 1 .314-.464z" />
              </svg>
            </span>
            <div>
              <div className="stat-label">Jumlah Produk</div>
              <div className="stat-value">{formatAngka(jumlahProduk)}</div>
              <div className="stat-caption">Produk yang tersedia di katalog</div>
            </div>
          </div>
        </div>

        <div className="col-md-6">
          <div className="stat-card">
            <span className="stat-icon" aria-hidden="true">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 1.6 1.6 4.8 8 8l6.4-3.2L8 1.6Z" fill="currentColor" stroke="none" />
                <path d="M1.6 8 8 11.2 14.4 8" />
                <path d="M1.6 11.2 8 14.4l6.4-3.2" />
              </svg>
            </span>
            <div>
              <div className="stat-label">Total Stok</div>
              <div className="stat-value">{formatAngka(totalStok)}</div>
              <div className="stat-caption">Seluruh varian di semua toko</div>
            </div>
          </div>
        </div>
      </div>

      <div className="admin-panel">
        <div className="admin-panel-header">
          <div>
            <h2 className="admin-panel-title">Daftar Produk dengan Stok Menipis</h2>
            <p className="admin-panel-hint">
              Produk dengan total stok seluruh toko paling banyak {BATAS_TOTAL_STOK_MENIPIS} unit.
            </p>
          </div>
        </div>

        {stokMenipis.length === 0 ? (
          <div className="empty-inline">
            <p className="mb-0">Tidak ada produk dengan stok menipis saat ini.</p>
          </div>
        ) : (
          <>
            <p className="table-scroll-hint d-md-none">Geser tabel ke samping untuk melihat kolom lainnya.</p>
            <div className="table-responsive" tabIndex={0} role="region" aria-label="Tabel produk dengan stok menipis">
              <table className="table table-admin table-menipis align-middle">
                <thead>
                  <tr>
                    <th scope="col">Produk</th>
                    <th scope="col">Kategori</th>
                    <th scope="col" className="text-end">Total Stok</th>
                    <th scope="col">Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  {stokMenipis.map((produk) => {
                    const total = Number(produk.total_stok);
                    return (
                      <tr key={produk.id_product}>
                        <td className="fw-semibold">{produk.nama_produk}</td>
                        <td>{produk.kategori}</td>
                        <td className="text-end fw-bold">{formatAngka(total)}</td>
                        <td>
                          <span className={`status-badge ${total <= 0 ? 'status-habis' : 'status-terbatas'}`}>
                            {total <= 0 ? 'Habis' : 'Stok Menipis'}
                          </span>
                          <div className="cell-note">
                            {Number(produk.lokasi_habis)} lokasi habis, {Number(produk.lokasi_terbatas)} lokasi terbatas
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </>
  );
}
