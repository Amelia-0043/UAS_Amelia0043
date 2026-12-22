import ProductForm from '@/components/ProductForm';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Tambah Produk',
};

export default function TambahProdukPage() {
  return (
    <ProductForm
      modeUbah={false}
      idProduk={0}
      awal={{
        nama_produk: '',
        kategori: '',
        harga: '',
        deskripsi: '',
        gambar: '/assets/img/products/placeholder.svg',
      }}
      awalVarian={[]}
    />
  );
}
