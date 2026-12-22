import Link from 'next/link';
import { notFound } from 'next/navigation';
import { query } from '@/lib/db';
import { formatRupiah, gambarUrl } from '@/lib/functions';
import StockChecker from '@/components/StockChecker';
import AiRecommendation from '@/components/AiRecommendation';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { id } = await params;
  if (!/^\d+$/.test(String(id))) return { title: 'Produk Tidak Ditemukan' };
  try {
    const hasil = await query('SELECT nama_produk FROM products WHERE id_product = ?', [parseInt(id, 10)]);
    const produk = hasil.rows[0];
    return { title: produk ? produk.nama_produk : 'Produk Tidak Ditemukan' };
  } catch {
    return { title: 'Detail Produk' };
  }
}

export default async function DetailProdukPage({ params }) {
  const { id } = await params;
  if (!/^\d+$/.test(String(id))) notFound();
  const idProduk = parseInt(id, 10);
  if (idProduk <= 0) notFound();

  let produk = null;
  let varian = [];
  let toko = [];

  try {
    const hasilProduk = await query(
      'SELECT id_product, nama_produk, kategori, deskripsi, harga, gambar FROM products WHERE id_product = ?',
      [idProduk]
    );
    produk = hasilProduk.rows[0] || null;
    if (!produk) notFound();

    const hasilVarian = await query(
      'SELECT id_variant, warna, ukuran FROM product_variants WHERE id_product = ? ORDER BY id_variant',
      [idProduk]
    );
    varian = hasilVarian.rows.map((v) => ({
      id_variant: Number(v.id_variant),
      warna: v.warna,
      ukuran: v.ukuran,
    }));

    const hasilToko = await query('SELECT id_store, nama_toko, lokasi FROM stores ORDER BY id_store');
    toko = hasilToko.rows.map((t) => ({
      id_store: Number(t.id_store),
      nama_toko: t.nama_toko,
      lokasi: t.lokasi,
    }));
  } catch (error) {
    if (error?.digest?.startsWith('NEXT_NOT_FOUND')) throw error;
    console.error('Gagal memuat produk:', error?.message || error);
  }

  if (!produk) notFound();

  return (
    <section className="detail-section">
      <div className="container">
        <nav aria-label="Breadcrumb">
          <ol className="breadcrumb breadcrumb-hm">
            <li className="breadcrumb-item"><Link href="/">Katalog</Link></li>
            <li className="breadcrumb-item active" aria-current="page">{produk.nama_produk}</li>
          </ol>
        </nav>

        <div className="row g-4 g-lg-5 align-items-start">
          <div className="col-md-6">
            <div className="product-gallery">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={gambarUrl(produk.gambar)}
                alt={`Gambar produk ${produk.nama_produk}`}
                width="600"
                height="750"
              />
            </div>
          </div>

          <div className="col-md-6">
            <div className="detail-info">
              <div className="detail-category">{produk.kategori}</div>
              <h1 className="detail-title">{produk.nama_produk}</h1>
              <div className="detail-price">{formatRupiah(produk.harga)}</div>
              <p className="detail-description" style={{ whiteSpace: 'pre-line' }}>{produk.deskripsi}</p>

              <StockChecker varian={varian} toko={toko} />
            </div>
          </div>
        </div>

        <div className="row mt-4 mt-lg-5">
          <div className="col-12">
            <AiRecommendation idProduk={idProduk} />
          </div>
        </div>
      </div>
    </section>
  );
}
