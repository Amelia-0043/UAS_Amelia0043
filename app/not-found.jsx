import Link from 'next/link';

export const metadata = {
  title: 'Produk Tidak Ditemukan',
};

export default function NotFound() {
  return (
    <section className="detail-section">
      <div className="container">
        <div className="empty-state empty-state-narrow">
          <span className="empty-state-icon" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 1a2.5 2.5 0 0 1 2.5 2.5v1.5h1A1.5 1.5 0 0 1 13 6.5v6A1.5 1.5 0 0 1 11.5 14h-7A1.5 1.5 0 0 1 3 12.5v-6A1.5 1.5 0 0 1 4.5 5h1V3.5A2.5 2.5 0 0 1 8 1m0 1a1.5 1.5 0 0 0-1.5 1.5V5h3V3.5A1.5 1.5 0 0 0 8 2m.5 6.25a.5.5 0 0 0-1 0v1.5a.5.5 0 0 0 1 0z" />
            </svg>
          </span>
          <h1>Produk tidak ditemukan</h1>
          <p>Produk yang Anda cari tidak tersedia atau tautannya sudah tidak berlaku. Silakan kembali ke katalog untuk melihat produk lain.</p>
          <Link className="btn btn-hm" href="/">Kembali ke Katalog</Link>
        </div>
      </div>
    </section>
  );
}
