import Link from 'next/link';
import { query } from '@/lib/db';
import { formatAngka, formatRupiah, gambarUrl, paramTunggal } from '@/lib/functions';
import FlashMessage from '@/components/FlashMessage';
import DeleteProductForm from '@/components/DeleteProductForm';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Kelola Produk',
};

export default async function KelolaProdukPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const pesan = paramTunggal(sp.pesan);
  const tipe = /gagal|tidak ditemukan|tidak valid|bermasalah/i.test(pesan) ? 'danger' : 'success';

  let daftarProduk = [];
  try {
    const hasil = await query(
      `SELECT p.id_product, p.nama_produk, p.kategori, p.harga, p.gambar,
              COUNT(DISTINCT v.id_variant) AS jumlah_varian,
              COALESCE(SUM(i.jumlah_stok), 0) AS total_stok
       FROM products p
       LEFT JOIN product_variants v ON v.id_product = p.id_product
       LEFT JOIN inventory i ON i.id_variant = v.id_variant
       GROUP BY p.id_product, p.nama_produk, p.kategori, p.harga, p.gambar
       ORDER BY p.id_product DESC`
    );
    daftarProduk = hasil.rows;
  } catch (error) {
    console.error('Gagal memuat daftar produk:', error?.message || error);
  }

  return (
    <>
      <div className="admin-heading">
        <div>
          <h1 className="admin-title">Kelola Produk</h1>
          <p className="admin-subtitle">Tambah, ubah, atau hapus produk beserta varian warna dan ukurannya.</p>
        </div>
        <Link className="btn btn-hm" href="/admin/produk/baru">
          <svg className="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d="M8 2a.5.5 0 0 1 .5.5v5h5a.5.5 0 0 1 0 1h-5v5a.5.5 0 0 1-1 0v-5h-5a.5.5 0 0 1 0-1h5v-5A.5.5 0 0 1 8 2" />
          </svg>
          Tambah Produk
        </Link>
      </div>

      <FlashMessage pesan={pesan} tipe={tipe} />

      <div className="admin-panel">
        {daftarProduk.length === 0 ? (
          <div className="empty-inline">
            <p className="mb-0">Belum ada produk. Klik tombol Tambah Produk untuk mulai menambahkan.</p>
          </div>
        ) : (
          <>
            <p className="table-scroll-hint d-md-none">Geser tabel ke samping untuk melihat kolom lainnya.</p>
            <div className="table-responsive" tabIndex={0} role="region" aria-label="Tabel daftar produk">
              <table className="table table-admin align-middle">
                <thead>
                  <tr>
                    <th scope="col">Produk</th>
                    <th scope="col">Kategori</th>
                    <th scope="col" className="text-end">Harga</th>
                    <th scope="col" className="text-end">Varian</th>
                    <th scope="col" className="text-end">Total Stok</th>
                    <th scope="col" className="text-end">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {daftarProduk.map((produk) => {
                    const idProduk = Number(produk.id_product);
                    return (
                      <tr key={idProduk}>
                        <td>
                          <div className="product-cell">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              className="admin-thumb"
                              src={gambarUrl(produk.gambar)}
                              alt={`Gambar ${produk.nama_produk}`}
                              width="56"
                              height="70"
                              loading="lazy"
                            />
                            <div>
                              <div className="fw-semibold">{produk.nama_produk}</div>
                              <div className="cell-note">ID Produk: {idProduk}</div>
                            </div>
                          </div>
                        </td>
                        <td>{produk.kategori}</td>
                        <td className="text-end text-nowrap">{formatRupiah(produk.harga)}</td>
                        <td className="text-end">{Number(produk.jumlah_varian)}</td>
                        <td className="text-end fw-semibold">{formatAngka(produk.total_stok)}</td>
                        <td>
                          <div className="table-actions">
                            <Link className="btn btn-outline-hm btn-aksi" href={`/admin/produk/${idProduk}/ubah`}>Ubah</Link>
                            <DeleteProductForm idProduk={idProduk} />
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
