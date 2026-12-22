import { notFound } from 'next/navigation';
import { query } from '@/lib/db';
import ProductForm from '@/components/ProductForm';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Ubah Produk',
};

export default async function UbahProdukPage({ params }) {
  const { id } = await params;
  if (!/^\d+$/.test(String(id))) notFound();
  const idProduk = parseInt(id, 10);
  if (idProduk <= 0) notFound();

  let produk = null;
  let varian = [];

  try {
    const hasil = await query(
      'SELECT id_product, nama_produk, kategori, deskripsi, harga, gambar FROM products WHERE id_product = ?',
      [idProduk]
    );
    produk = hasil.rows[0] || null;
    if (!produk) notFound();

    const hasilVarian = await query(
      'SELECT id_variant, warna, ukuran FROM product_variants WHERE id_product = ? ORDER BY id_variant',
      [idProduk]
    );
    varian = hasilVarian.rows.map((v) => ({ warna: v.warna, ukuran: v.ukuran }));
  } catch (error) {
    if (error?.digest?.startsWith('NEXT_NOT_FOUND')) throw error;
    console.error('Gagal memuat produk untuk diubah:', error?.message || error);
  }

  if (!produk) notFound();

  return (
    <ProductForm
      modeUbah
      idProduk={idProduk}
      awal={{
        nama_produk: produk.nama_produk,
        kategori: produk.kategori,
        harga: String(produk.harga),
        deskripsi: produk.deskripsi,
        gambar: produk.gambar,
      }}
      awalVarian={varian}
    />
  );
}
