import { NextResponse } from 'next/server';
import { GAYA_REKOMENDASI, TUJUAN_REKOMENDASI } from '@/lib/functions';
import {
  buatRekomendasiOutfit,
  ProdukTidakDitemukanError,
  AiGagalError,
  InputError,
} from '@/lib/rekomendasi';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function kirimJson(data, status = 200, headerTambahan = {}) {
  return NextResponse.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store', ...headerTambahan },
  });
}

export async function POST(request) {
  const tipeKonten = request.headers.get('content-type') || '';
  if (!tipeKonten.toLowerCase().includes('application/json')) {
    return kirimJson({ success: false, message: 'Format permintaan harus JSON.' }, 415);
  }

  // Permintaan dari browser harus berasal dari origin yang sama.
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (origin) {
    try {
      if (new URL(origin).host !== host) {
        return kirimJson({ success: false, message: 'Permintaan tidak diizinkan.' }, 403);
      }
    } catch {
      return kirimJson({ success: false, message: 'Permintaan tidak diizinkan.' }, 403);
    }
  }

  const bodyMentah = await request.text();
  if (bodyMentah.length > 10000) {
    return kirimJson({ success: false, message: 'Permintaan terlalu besar.' }, 413);
  }

  let data;
  try {
    data = JSON.parse(bodyMentah);
  } catch {
    return kirimJson({ success: false, message: 'Format permintaan tidak valid.' }, 400);
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return kirimJson({ success: false, message: 'Format permintaan tidak valid.' }, 400);
  }

  const idMentah = data.id_product;
  let idProduk = null;
  if (Number.isInteger(idMentah) && idMentah > 0) {
    idProduk = idMentah;
  } else if (typeof idMentah === 'string' && /^\d+$/.test(idMentah.trim()) && parseInt(idMentah.trim(), 10) > 0) {
    idProduk = parseInt(idMentah.trim(), 10);
  }
  if (!idProduk) {
    return kirimJson({ success: false, message: 'Produk yang dipilih tidak valid.' }, 400);
  }

  const gaya = typeof data.gaya === 'string' ? data.gaya.trim() : '';
  if (!GAYA_REKOMENDASI.includes(gaya)) {
    return kirimJson({ success: false, message: 'Pilihan gaya tidak valid.' }, 400);
  }

  const tujuan = typeof data.tujuan === 'string' ? data.tujuan.trim() : '';
  if (!TUJUAN_REKOMENDASI.includes(tujuan)) {
    return kirimJson({ success: false, message: 'Pilihan tujuan tidak valid.' }, 400);
  }

  try {
    const hasil = await buatRekomendasiOutfit(idProduk, gaya, tujuan);
    return kirimJson({ success: true, data: hasil }, 200);
  } catch (error) {
    if (error instanceof ProdukTidakDitemukanError) {
      return kirimJson({ success: false, message: 'Produk tidak ditemukan.' }, 404);
    }
    if (error instanceof InputError) {
      return kirimJson({ success: false, message: error.message }, 400);
    }
    if (error instanceof AiGagalError) {
      return kirimJson({ success: false, message: error.message }, 502);
    }
    console.error('API rekomendasi gagal:', error?.message || error);
    return kirimJson({ success: false, message: 'Maaf, terjadi kesalahan saat membuat rekomendasi. Silakan coba lagi.' }, 500);
  }
}

export async function GET() {
  return kirimJson({ success: false, message: 'Metode tidak diizinkan.' }, 405, { Allow: 'POST' });
}
