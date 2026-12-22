'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logoutAction } from '@/app/admin/actions';

const MENU = [
  { href: '/admin', label: 'Dashboard', cocok: (p) => p === '/admin' },
  { href: '/admin/produk', label: 'Kelola Produk', cocok: (p) => p.startsWith('/admin/produk') },
  { href: '/admin/stok', label: 'Kelola Stok', cocok: (p) => p.startsWith('/admin/stok') },
];

export default function AdminNav() {
  const pathname = usePathname() || '';

  return (
    <nav className="admin-subnav" aria-label="Menu admin">
      <div className="container">
        <div className="admin-subnav-inner">
          <div className="admin-tabs">
            {MENU.map((menu) => {
              const aktif = menu.cocok(pathname);
              return (
                <Link
                  key={menu.href}
                  className={`admin-tab${aktif ? ' active' : ''}`}
                  href={menu.href}
                  aria-current={aktif ? 'page' : undefined}
                >
                  {menu.label}
                </Link>
              );
            })}
          </div>

          <form action={logoutAction} className="m-0">
            <button type="submit" className="btn btn-outline-hm btn-keluar">
              <svg className="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M10 12.5a.5.5 0 0 1-.5.5h-8a.5.5 0 0 1-.5-.5v-9a.5.5 0 0 1 .5-.5h8a.5.5 0 0 1 .5.5v2a.5.5 0 0 0 1 0v-2A1.5 1.5 0 0 0 9.5 2h-8A1.5 1.5 0 0 0 0 3.5v9A1.5 1.5 0 0 0 1.5 14h8a1.5 1.5 0 0 0 1.5-1.5v-2a.5.5 0 0 0-1 0z" />
                <path fillRule="evenodd" d="M15.854 8.354a.5.5 0 0 0 0-.708l-3-3a.5.5 0 0 0-.708.708L14.293 7.5H5.5a.5.5 0 0 0 0 1h8.793l-2.147 2.146a.5.5 0 0 0 .708.708z" />
              </svg>
              Keluar
            </button>
          </form>
        </div>
      </div>
    </nav>
  );
}
