'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function SiteHeader() {
  const pathname = usePathname() || '/';
  const katalogAktif = pathname === '/' || pathname.startsWith('/produk');
  const loginAktif = pathname.startsWith('/admin/login');

  return (
    <>
      <a className="skip-link" href="#konten-utama">Lewati ke konten utama</a>

      <header>
        <nav className="navbar navbar-expand-lg navbar-hm sticky-top" aria-label="Navigasi utama">
          <div className="container">
            <Link className="navbar-brand" href="/">
              <span className="brand-mark">H&amp;M</span>{' '}
              <span className="brand-name">Smart Shopping Assistant</span>
            </Link>

            <button
              className="navbar-toggler"
              type="button"
              data-bs-toggle="collapse"
              data-bs-target="#navbarUtama"
              aria-controls="navbarUtama"
              aria-expanded="false"
              aria-label="Buka menu navigasi"
            >
              <span className="navbar-toggler-icon"></span>
            </button>

            <div className="collapse navbar-collapse" id="navbarUtama">
              <ul className="navbar-nav ms-auto align-items-lg-center gap-lg-1">
                <li className="nav-item">
                  <Link
                    className={`nav-link nav-link-hm${katalogAktif ? ' active' : ''}`}
                    href="/"
                    aria-current={katalogAktif ? 'page' : undefined}
                  >
                    Katalog
                  </Link>
                </li>
                <li className="nav-item">
                  <Link
                    className={`nav-link nav-link-hm${loginAktif ? ' active' : ''}`}
                    href="/admin/login"
                    aria-current={loginAktif ? 'page' : undefined}
                  >
                    Login Admin
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </nav>
      </header>
    </>
  );
}
