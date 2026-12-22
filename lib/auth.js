import crypto from 'crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

const NAMA_COOKIE = 'hm_admin_session';
const UMUR_SESI_DETIK = 60 * 60 * 8; // 8 jam

function rahasiaSesi() {
  return process.env.SESSION_SECRET || 'dev-secret-hm-smart-shopping-ganti-di-produksi';
}

export function buatTokenSesi(admin) {
  const isi = {
    id_user: admin.id_user,
    nama: admin.nama,
    email: admin.email,
    exp: Date.now() + UMUR_SESI_DETIK * 1000,
  };
  const data = Buffer.from(JSON.stringify(isi), 'utf8').toString('base64url');
  const tandaTangan = crypto.createHmac('sha256', rahasiaSesi()).update(data).digest('base64url');
  return `${data}.${tandaTangan}`;
}

export function bacaTokenSesi(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    return null;
  }
  const [data, tandaTangan] = token.split('.');
  if (!data || !tandaTangan) {
    return null;
  }
  const diharapkan = crypto.createHmac('sha256', rahasiaSesi()).update(data).digest('base64url');
  const a = Buffer.from(tandaTangan);
  const b = Buffer.from(diharapkan);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  try {
    const isi = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!isi.exp || isi.exp < Date.now()) {
      return null;
    }
    return isi;
  } catch {
    return null;
  }
}

export async function ambilAdmin() {
  const store = await cookies();
  const token = store.get(NAMA_COOKIE)?.value;
  return bacaTokenSesi(token);
}

export async function wajibAdmin() {
  const admin = await ambilAdmin();
  if (!admin) {
    redirect('/admin/login');
  }
  return admin;
}

export async function pasangSesiAdmin(admin) {
  const store = await cookies();
  store.set(NAMA_COOKIE, buatTokenSesi(admin), {
    httpOnly: true,
    sameSite: 'lax',
    secure: Boolean(process.env.VERCEL),
    path: '/',
    maxAge: UMUR_SESI_DETIK,
  });
}

export async function hapusSesiAdmin() {
  const store = await cookies();
  store.set(NAMA_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: Boolean(process.env.VERCEL),
    path: '/',
    maxAge: 0,
  });
}
