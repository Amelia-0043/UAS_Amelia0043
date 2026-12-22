import {
  GAYA_REKOMENDASI,
  TUJUAN_REKOMENDASI,
  MAKS_ITEM_REKOMENDASI,
  formatRupiah,
  gambarUrl,
  teksAman,
} from './functions';
import { query } from './db';

export class ProdukTidakDitemukanError extends Error {}

export class AiGagalError extends Error {}

export class InputError extends Error {}

const GEMINI_URL_DASAR = 'https://generativelanguage.googleapis.com/v1beta';

/** Mengambil seluruh katalog untuk dikirim ke AI: id, nama, kategori, warna, deskripsi. */
export async function ambilKatalogUntukAi() {
  const hasilProduk = await query(
    'SELECT id_product, nama_produk, kategori, deskripsi FROM products ORDER BY id_product'
  );
  const hasilVarian = await query(
    'SELECT id_product, warna FROM product_variants ORDER BY id_product, id_variant'
  );

  const warnaPerProduk = new Map();
  for (const varian of hasilVarian.rows) {
    const id = Number(varian.id_product);
    if (!warnaPerProduk.has(id)) warnaPerProduk.set(id, []);
    const daftar = warnaPerProduk.get(id);
    if (!daftar.includes(varian.warna)) daftar.push(varian.warna);
  }

  return hasilProduk.rows.map((produk) => {
    const id = Number(produk.id_product);
    return {
      id_product: id,
      nama_produk: produk.nama_produk,
      kategori: produk.kategori,
      warna: warnaPerProduk.get(id) || [],
      deskripsi: produk.deskripsi,
    };
  });
}

/** Menyusun body permintaan Gemini API dengan paksaan output JSON. */
export function susunPayloadGemini(promptSistem, promptPengguna) {
  return {
    systemInstruction: { parts: [{ text: promptSistem }] },
    contents: [{ role: 'user', parts: [{ text: promptPengguna }] }],
    generationConfig: {
      temperature: 0.5,
      maxOutputTokens: 2048,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          items: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                id_product: { type: 'INTEGER' },
                alasan: { type: 'STRING' },
              },
              required: ['id_product', 'alasan'],
            },
          },
          penjelasan: { type: 'STRING' },
        },
        required: ['items', 'penjelasan'],
      },
    },
  };
}

function ekstrakTeksGemini(data) {
  if (!Array.isArray(data?.candidates) || data.candidates.length === 0) {
    if (data?.promptFeedback?.blockReason) {
      console.error('Rekomendasi AI: permintaan diblokir -', data.promptFeedback.blockReason);
      throw new AiGagalError('Maaf, AI tidak dapat membuat rekomendasi untuk pilihan tersebut. Silakan coba pilihan lain.');
    }
    console.error('Rekomendasi AI: Gemini tidak mengembalikan kandidat jawaban.');
    throw new AiGagalError('Maaf, AI tidak memberikan jawaban. Silakan coba lagi.');
  }

  const kandidat = data.candidates[0];
  const finishReason = kandidat?.finishReason || '';
  if (finishReason && finishReason !== 'STOP') {
    console.error('Rekomendasi AI: finishReason', finishReason);
    throw new AiGagalError('Maaf, AI tidak dapat menyelesaikan rekomendasi. Silakan coba lagi.');
  }

  let teks = '';
  for (const part of kandidat?.content?.parts || []) {
    if (!part || typeof part.text !== 'string' || part.thought) continue;
    teks += part.text;
  }
  teks = teks.trim();
  if (!teks) {
    console.error('Rekomendasi AI: teks jawaban Gemini kosong.');
    throw new AiGagalError('Maaf, AI tidak memberikan jawaban. Silakan coba lagi.');
  }
  return teks;
}

/** Memanggil Gemini API dari server. API key tidak pernah dikirim ke browser. */
export async function mintaTeksGemini(payload, opsi = {}) {
  const apiKey = String(opsi.apiKey ?? process.env.GEMINI_API_KEY ?? '').trim();
  const model = String(opsi.model ?? process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite').trim();
  const urlDasar = String(opsi.urlDasar ?? GEMINI_URL_DASAR).replace(/\/+$/, '');

  if (!apiKey || apiKey.startsWith('GANTI_') || !model) {
    console.error('Rekomendasi AI: API key atau model Gemini belum diatur.');
    throw new AiGagalError('Maaf, rekomendasi AI belum tersedia karena konfigurasi API belum lengkap. Silakan hubungi admin.');
  }

  const modelBersih = model.replace(/^models\//, '');
  const url = `${urlDasar}/models/${encodeURIComponent(modelBersih)}:generateContent`;
  const body = JSON.stringify(payload);

  for (let percobaan = 1; percobaan <= 2; percobaan++) {
    const pengendali = new AbortController();
    const timer = setTimeout(() => pengendali.abort(), 25000);
    let respons;
    let teksRespons;

    try {
      respons = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body,
        signal: pengendali.signal,
        cache: 'no-store',
      });
      teksRespons = await respons.text();
    } catch (error) {
      clearTimeout(timer);
      console.error('Rekomendasi AI: permintaan ke Gemini gagal -', error?.message || error);
      throw new AiGagalError('Maaf, layanan AI tidak dapat dihubungi. Periksa koneksi internet lalu coba lagi.');
    }
    clearTimeout(timer);

    if (respons.status === 200) {
      let data;
      try {
        data = JSON.parse(teksRespons);
      } catch {
        console.error('Rekomendasi AI: respons Gemini bukan JSON yang valid.');
        throw new AiGagalError('Maaf, jawaban AI tidak dapat diproses. Silakan coba lagi.');
      }
      return ekstrakTeksGemini(data);
    }

    // Coba ulang sekali untuk gangguan sementara dari server Gemini.
    if (percobaan === 1 && [500, 502, 503, 504].includes(respons.status)) {
      console.error(`Rekomendasi AI: HTTP ${respons.status} dari Gemini, mencoba ulang sekali.`);
      await new Promise((resolve) => setTimeout(resolve, 800));
      continue;
    }

    console.error(`Rekomendasi AI: HTTP ${respons.status} - ${String(teksRespons).slice(0, 500)}`);
    if (respons.status === 429) {
      throw new AiGagalError('Maaf, layanan AI sedang sibuk atau kuota habis. Silakan coba lagi beberapa saat lagi.');
    }
    if (respons.status === 401 || respons.status === 403) {
      throw new AiGagalError('Maaf, rekomendasi AI belum bisa diakses karena konfigurasi API tidak valid. Silakan hubungi admin.');
    }
    if (respons.status === 404) {
      throw new AiGagalError('Maaf, model AI yang dikonfigurasi tidak ditemukan. Silakan hubungi admin.');
    }
    throw new AiGagalError('Maaf, layanan AI sedang mengalami gangguan. Silakan coba lagi beberapa saat lagi.');
  }

  throw new AiGagalError('Maaf, layanan AI sedang mengalami gangguan. Silakan coba lagi beberapa saat lagi.');
}

/** Menguraikan teks jawaban AI menjadi daftar item dan penjelasan. */
export function uraikanJawabanAi(teks) {
  let bersih = String(teks || '').trim();
  const pagar = bersih.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (pagar) bersih = pagar[1].trim();

  let data;
  try {
    data = JSON.parse(bersih);
  } catch {
    console.error('Rekomendasi AI: format JSON tidak sesuai -', String(teks).slice(0, 500));
    throw new AiGagalError('Maaf, jawaban AI tidak dapat diproses. Silakan coba lagi.');
  }

  if (!data || typeof data !== 'object' || !Array.isArray(data.items)) {
    console.error('Rekomendasi AI: JSON tidak memiliki array items.');
    throw new AiGagalError('Maaf, jawaban AI tidak dapat diproses. Silakan coba lagi.');
  }

  const items = [];
  for (const item of data.items) {
    if (!item || typeof item !== 'object') continue;

    let idProduk = 0;
    if (Number.isInteger(item.id_product)) {
      idProduk = item.id_product;
    } else if (typeof item.id_product === 'string' && /^\d+$/.test(item.id_product.trim())) {
      idProduk = parseInt(item.id_product.trim(), 10);
    }

    let alasan = typeof item.alasan === 'string' ? item.alasan.trim() : '';
    if (idProduk <= 0 || !alasan) continue;
    alasan = alasan.slice(0, 300);
    items.push({ id_product: idProduk, alasan });
  }

  let penjelasan = typeof data.penjelasan === 'string' ? data.penjelasan.trim() : '';
  penjelasan = penjelasan.slice(0, 600);

  return { items, penjelasan };
}

/**
 * Validasi setiap id_product ke database.
 * Hanya produk yang benar-benar ada yang ditampilkan; produk terpilih, duplikat,
 * dan ID yang tidak ada di database diabaikan. Maksimal 4 item.
 */
export async function validasiItemRekomendasi(hasilAi, idProdukTerpilih) {
  const kandidat = Array.isArray(hasilAi?.items) ? hasilAi.items : [];
  if (kandidat.length === 0) {
    throw new AiGagalError('Maaf, AI tidak memberikan rekomendasi produk yang bisa ditampilkan. Silakan coba lagi.');
  }

  const idKandidat = Array.from(new Set(kandidat.map((item) => Number(item.id_product))));
  const placeholders = idKandidat.map(() => '?').join(', ');
  const hasil = await query(
    `SELECT id_product, nama_produk, kategori, harga, gambar FROM products WHERE id_product IN (${placeholders})`,
    idKandidat
  );

  const petaProduk = new Map();
  for (const produk of hasil.rows) {
    petaProduk.set(Number(produk.id_product), produk);
  }

  const itemsFinal = [];
  const idTerpakai = new Set();

  for (const item of kandidat) {
    const id = Number(item.id_product);
    if (id === idProdukTerpilih) continue;
    if (idTerpakai.has(id)) continue;
    if (!petaProduk.has(id)) continue;

    const produk = petaProduk.get(id);
    const harga = Number(produk.harga);
    itemsFinal.push({
      id_product: id,
      nama_produk: produk.nama_produk,
      kategori: produk.kategori,
      harga,
      harga_format: formatRupiah(harga),
      gambar: gambarUrl(produk.gambar),
      alasan: item.alasan,
    });
    idTerpakai.add(id);
    if (itemsFinal.length >= MAKS_ITEM_REKOMENDASI) break;
  }

  if (itemsFinal.length === 0) {
    console.error('Rekomendasi AI: tidak ada id_product valid dari jawaban AI.');
    throw new AiGagalError('Maaf, AI tidak memberikan rekomendasi produk yang valid. Silakan coba lagi.');
  }

  let penjelasan = teksAman(hasilAi?.penjelasan);
  if (!penjelasan) {
    penjelasan = 'Berikut produk pelengkap yang cocok untuk dipadukan dengan pilihan Anda.';
  }

  return { items: itemsFinal, penjelasan };
}

const PROMPT_SISTEM = `Kamu adalah asisten stylist fashion yang membantu pengguna memilih produk pelengkap outfit dari katalog toko.

Aturan wajib:
1. Rekomendasikan 2 sampai 4 produk pelengkap yang cocok dipadukan dengan produk yang dipilih pengguna.
2. Jangan merekomendasikan produk yang sedang dipilih pengguna.
3. Hanya pilih produk yang id_product-nya ada pada daftar_produk_katalog. Jangan mengarang produk atau id.
4. Pilih kategori yang saling melengkapi agar outfit lengkap dan sesuai dengan preferensi gaya serta tujuan penggunaan.
5. Tulis alasan singkat untuk setiap produk, maksimal 25 kata, dalam bahasa Indonesia.
6. Tulis penjelasan singkat 1-2 kalimat tentang keseluruhan paduan outfit, dalam bahasa Indonesia.
7. Jawab HANYA dengan JSON valid tanpa teks lain, dengan format persis:
{"items":[{"id_product":1,"alasan":"..."}],"penjelasan":"..."}`;

/**
 * Membuat rekomendasi outfit, memvalidasi id_product ke database, lalu menyimpannya.
 * @param {object} opsi Opsional untuk pengujian: { pemanggilAi }
 */
export async function buatRekomendasiOutfit(idProduk, gaya, tujuan, opsi = {}) {
  if (!GAYA_REKOMENDASI.includes(gaya)) {
    throw new InputError('Pilihan gaya tidak valid.');
  }
  if (!TUJUAN_REKOMENDASI.includes(tujuan)) {
    throw new InputError('Pilihan tujuan tidak valid.');
  }

  const katalogAi = await ambilKatalogUntukAi();
  const produkTerpilih = katalogAi.find((produk) => produk.id_product === idProduk);
  if (!produkTerpilih) {
    throw new ProdukTidakDitemukanError('Produk tidak ditemukan.');
  }

  const permintaan = {
    produk_dipilih: produkTerpilih,
    preferensi_gaya: gaya,
    tujuan_penggunaan: tujuan,
    daftar_produk_katalog: katalogAi,
  };
  const promptPengguna = 'Buat rekomendasi outfit berdasarkan data berikut:\n' + JSON.stringify(permintaan, null, 2);
  const payload = susunPayloadGemini(PROMPT_SISTEM, promptPengguna);

  const pemanggil = opsi.pemanggilAi || ((p) => mintaTeksGemini(p));
  let teksJawaban;
  try {
    teksJawaban = await pemanggil(payload);
  } catch (error) {
    if (error instanceof AiGagalError) throw error;
    console.error('Rekomendasi AI: pemanggil AI gagal -', error?.message || error);
    throw new AiGagalError('Maaf, rekomendasi AI belum bisa dibuat saat ini. Silakan coba lagi beberapa saat lagi.');
  }

  if (typeof teksJawaban !== 'string' || !teksJawaban.trim()) {
    throw new AiGagalError('Maaf, AI tidak memberikan jawaban. Silakan coba lagi.');
  }

  const hasilAi = uraikanJawabanAi(teksJawaban);
  const hasilFinal = await validasiItemRekomendasi(hasilAi, idProduk);

  // Simpan hanya item yang sudah tervalidasi ke database.
  const untukDisimpan = {
    items: hasilFinal.items.map((item) => ({ id_product: item.id_product, alasan: item.alasan })),
    penjelasan: hasilFinal.penjelasan,
  };

  let idRekomendasi;
  try {
    const simpan = await query(
      `INSERT INTO outfit_recommendations
        (id_user, id_product, preferensi_gaya, tujuan_penggunaan, hasil_rekomendasi)
       VALUES (NULL, ?, ?, ?, ?)`,
      [idProduk, gaya, tujuan, JSON.stringify(untukDisimpan)]
    );
    idRekomendasi = Number(simpan.lastInsertRowid || 0);
    if (!idRekomendasi) {
      const cek = await query('SELECT last_insert_rowid() AS id');
      idRekomendasi = Number(cek.rows[0]?.id || 0);
    }
  } catch (error) {
    console.error('Rekomendasi AI: gagal menyimpan ke database -', error?.message || error);
    throw new AiGagalError('Maaf, rekomendasi gagal disimpan. Silakan coba lagi.');
  }

  return {
    id_recommendation: idRekomendasi,
    items: hasilFinal.items,
    penjelasan: hasilFinal.penjelasan,
  };
}
