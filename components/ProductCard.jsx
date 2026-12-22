import Link from 'next/link';
import { formatRupiah, warnaHex, gambarUrl } from '@/lib/functions';

export default function ProductCard({ produk, warnaList, ukuranList }) {
  const urlDetail = `/produk/${produk.id_product}`;

  return (
    <article className="product-card">
      <Link className="product-thumb" href={urlDetail} tabIndex={-1} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={gambarUrl(produk.gambar)} alt="" width="600" height="750" loading="lazy" decoding="async" />
      </Link>

      <div className="product-body">
        <div className="product-category">{produk.kategori}</div>
        <h2 className="product-name">
          <Link href={urlDetail}>{produk.nama_produk}</Link>
        </h2>
        <div className="product-price">{formatRupiah(produk.harga)}</div>

        <div className="product-options">
          <div className="product-option">
            <span className="option-label">Warna</span>
            <div className="option-values">
              {warnaList.map((warna) => (
                <span className="color-chip" key={warna}>
                  <span className="color-swatch" style={{ backgroundColor: warnaHex(warna) }} aria-hidden="true"></span>
                  {warna}
                </span>
              ))}
            </div>
          </div>
          <div className="product-option">
            <span className="option-label">Ukuran</span>
            <div className="option-values">
              {ukuranList.map((ukuran) => (
                <span className="size-chip" key={ukuran}>{ukuran}</span>
              ))}
            </div>
          </div>
        </div>

        <Link className="btn btn-outline-hm" href={urlDetail}>
          Lihat Detail
          <svg className="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M1 8a.5.5 0 0 1 .5-.5h11.793l-3.147-3.146a.5.5 0 0 1 .708-.708l4 4a.5.5 0 0 1 0 .708l-4 4a.5.5 0 0 1-.708-.708L13.293 8.5H1.5A.5.5 0 0 1 1 8" />
          </svg>
        </Link>
      </div>
    </article>
  );
}
