import 'bootstrap/dist/css/bootstrap.min.css';
import './globals.css';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import BootstrapClient from '@/components/BootstrapClient';

export const metadata = {
  title: {
    default: 'H&M Smart Shopping Assistant',
    template: '%s | H&M Smart Shopping Assistant',
  },
  description: 'H&M Smart Shopping Assistant - katalog produk fashion dengan pengecekan stok toko dan rekomendasi outfit AI.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body className="d-flex flex-column min-vh-100">
        <SiteHeader />
        <main id="konten-utama" className="flex-grow-1">
          {children}
        </main>
        <SiteFooter />
        <BootstrapClient />
      </body>
    </html>
  );
}
