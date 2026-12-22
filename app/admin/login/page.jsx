import { redirect } from 'next/navigation';
import { ambilAdmin } from '@/lib/auth';
import { paramTunggal } from '@/lib/functions';
import LoginForm from '@/components/LoginForm';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Login Admin',
};

export default async function LoginPage({ searchParams }) {
  if (await ambilAdmin()) {
    redirect('/admin');
  }
  const sp = (await searchParams) || {};
  const info = paramTunggal(sp.keluar) === '1' ? 'Anda telah keluar dari halaman admin.' : '';

  return (
    <section className="login-section">
      <div className="container">
        <div className="login-card">
          <div className="login-icon" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 1a2.5 2.5 0 0 1 2.5 2.5V5h1A1.5 1.5 0 0 1 13 6.5v6A1.5 1.5 0 0 1 11.5 14h-7A1.5 1.5 0 0 1 3 12.5v-6A1.5 1.5 0 0 1 4.5 5h1V3.5A2.5 2.5 0 0 1 8 1m0 1a1.5 1.5 0 0 0-1.5 1.5V5h3V3.5A1.5 1.5 0 0 0 8 2m.5 6.25a.5.5 0 0 0-1 0v1.5a.5.5 0 0 0 1 0z" />
            </svg>
          </div>

          <h1 className="login-title">Login Admin</h1>
          <p className="login-subtitle">Masuk untuk mengelola produk dan stok.</p>

          {info && <div className="alert alert-info" role="status">{info}</div>}
          <LoginForm />
        </div>
      </div>
    </section>
  );
}
