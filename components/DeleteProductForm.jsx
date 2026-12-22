'use client';

import { hapusProdukAction } from '@/app/admin/actions';

export default function DeleteProductForm({ idProduk }) {
  return (
    <form
      action={hapusProdukAction}
      className="m-0"
      onSubmit={(event) => {
        const yakin = window.confirm(
          'Hapus produk ini beserta semua varian dan stoknya? Tindakan ini tidak dapat dibatalkan.'
        );
        if (!yakin) event.preventDefault();
      }}
    >
      <input type="hidden" name="id_product" value={idProduk} />
      <button type="submit" className="btn btn-outline-hm btn-aksi btn-hapus">Hapus</button>
    </form>
  );
}
