import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { statusStok } from '@/lib/functions';

export const dynamic = 'force-dynamic';

function kirimJson(data, status = 200, headerTambahan = {}) {
  return NextResponse.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store', ...headerTambahan },
  });
}

function parseIdPositif(nilai) {
  if (typeof nilai !== 'string' || !/^\d+$/.test(nilai)) return null;
  const angka = parseInt(nilai, 10);
  return angka > 0 ? angka : null;
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const idVariant = parseIdPositif(searchParams.get('id_variant') || '');
  const idStore = parseIdPositif(searchParams.get('id_store') || '');

  if (!idVariant || !idStore) {
    return kirimJson({
      success: false,
      message: 'Parameter id_variant dan id_store harus berupa angka positif.',
    }, 400);
  }

  try {
    const hasil = await query(
      `SELECT i.jumlah_stok
       FROM product_variants v
       JOIN stores s ON s.id_store = ?
       LEFT JOIN inventory i ON i.id_variant = v.id_variant AND i.id_store = s.id_store
       WHERE v.id_variant = ?`,
      [idStore, idVariant]
    );

    if (hasil.rows.length === 0) {
      return kirimJson({ success: false, message: 'Varian atau toko tidak ditemukan.' }, 404);
    }

    const stok = Number(hasil.rows[0]?.jumlah_stok ?? 0);
    const status = statusStok(stok);
    return kirimJson({
      success: true,
      stock: stok,
      status: status.label,
      status_code: status.kode,
    });
  } catch (error) {
    console.error('API stok gagal:', error?.message || error);
    return kirimJson({ success: false, message: 'Stok belum bisa dimuat. Silakan coba lagi.' }, 500);
  }
}

export async function POST() {
  return kirimJson({ success: false, message: 'Metode tidak diizinkan.' }, 405, { Allow: 'GET' });
}
