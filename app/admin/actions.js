'use server';

import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { query, withTransaction } from '@/lib/db';
import { pasangSesiAdmin, hapusSesiAdmin, wajibAdmin } from '@/lib/auth';
import { KATEGORI_PRODUK, teksAman } from '@/lib/functions';

function alamatPesan(path, pesan) {
  return `${path}${path.includes('?') ? '&' : '?'}pesan=${encodeURIComponent(pesan)}`;
}

async function idTerakhir(executor) {
  const hasil = await executor.execute('SELECT last_insert_rowid() AS id');
  return Number(hasil.rows[0]?.id ?? 0);
}

function kunciVarian(warna, ukuran) {
  return `${String(warna).trim().toLowerCase()}|${String(ukuran).trim().toLowerCase()}`;
}

function deteksiMimeGambar(buffer) {
  if (!buffer || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47 &&
    buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') {
    return 'image/webp';
  }
  return null;
}

/* -------------------------------------------------------------------------- */
/* Login & logout                                                             */
/* -------------------------------------------------------------------------- */

export async function loginAction(prevState, formData) {
  const email = teksAman(formData.get('email'));
  const passwordMentah = formData.get('password');
  const password = typeof passwordMentah === 'string' ? passwordMentah : '';

  if (!email || !password) {
    return { error: 'Email dan password wajib diisi.' };
  }
  if (email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Format email tidak valid.' };
  }
  if (password.length > 200) {
    return { error: 'Email atau password salah.' };
  }

  let user = null;
  try {
    const hasil = await query(
      'SELECT id_user, nama, email, password, role FROM users WHERE email = ? LIMIT 1',
      [email]
    );
    user = hasil.rows[0] || null;
  } catch (error) {
    console.error('Login gagal mengakses database:', error?.message || error);
    return { error: 'Login belum bisa diproses karena database bermasalah. Silakan coba lagi.' };
  }

  if (!user || user.role !== 'admin' || !bcrypt.compareSync(password, user.password)) {
    return { error: 'Email atau password salah.' };
  }

  await pasangSesiAdmin({
    id_user: Number(user.id_user),
    nama: user.nama,
    email: user.email,
  });

  redirect(alamatPesan('/admin', `Selamat datang, ${user.nama}!`));
}

export async function logoutAction() {
  await hapusSesiAdmin();
  redirect('/admin/login?keluar=1');
}

/* -------------------------------------------------------------------------- */
/* Produk                                                                     */
/* -------------------------------------------------------------------------- */

export async function simpanProdukAction(formData) {
  await wajibAdmin();

  const idMentah = String(formData.get('id_product') ?? '0');
  if (idMentah !== '' && !/^\d+$/.test(idMentah)) {
    return { errors: ['Produk tidak ditemukan.'] };
  }
  const idProduk = idMentah === '' ? 0 : parseInt(idMentah, 10);
  const modeUbah = idProduk > 0;

  const nama = teksAman(formData.get('nama_produk'));
  const kategori = teksAman(formData.get('kategori'));
  const hargaTeks = teksAman(formData.get('harga'));
  const deskripsi = teksAman(formData.get('deskripsi'));

  const errors = [];

  if (!nama) errors.push('Nama produk wajib diisi.');
  else if (nama.length > 120) errors.push('Nama produk maksimal 120 karakter.');

  if (!KATEGORI_PRODUK.includes(kategori)) errors.push('Pilih kategori produk yang valid.');

  const hargaValid = /^\d+$/.test(hargaTeks) ? parseInt(hargaTeks, 10) : NaN;
  if (!hargaTeks || Number.isNaN(hargaValid) || hargaValid < 0 || hargaValid > 1000000000) {
    errors.push('Harga wajib berupa angka bulat antara 0 sampai 1.000.000.000.');
  }

  if (!deskripsi) errors.push('Deskripsi produk wajib diisi.');
  else if (deskripsi.length > 2000) errors.push('Deskripsi produk maksimal 2000 karakter.');

  const warnaInput = formData.getAll('varian_warna').map((v) => teksAman(v));
  const ukuranInput = formData.getAll('varian_ukuran').map((v) => teksAman(v));
  const jumlahBaris = Math.max(warnaInput.length, ukuranInput.length);
  if (jumlahBaris > 100) errors.push('Jumlah varian maksimal 100 baris.');

  const barisVarian = [];
  const batasBaris = Math.min(jumlahBaris, 100);
  for (let i = 0; i < batasBaris; i++) {
    const warna = warnaInput[i] || '';
    const ukuran = ukuranInput[i] || '';
    if (!warna && !ukuran) continue;
    barisVarian.push({ warna, ukuran });
  }

  if (barisVarian.length === 0) {
    if (!errors.includes('Tambahkan minimal satu varian warna dan ukuran.')) {
      errors.push('Tambahkan minimal satu varian warna dan ukuran.');
    }
  } else {
    const kunciTerpakai = new Set();
    barisVarian.forEach((baris, indeks) => {
      const nomor = indeks + 1;
      if (!baris.warna || !baris.ukuran) {
        errors.push(`Baris varian ke-${nomor}: warna dan ukuran wajib diisi.`);
      }
      if (baris.warna.length > 50) errors.push(`Baris varian ke-${nomor}: nama warna maksimal 50 karakter.`);
      if (baris.ukuran.length > 20) errors.push(`Baris varian ke-${nomor}: ukuran maksimal 20 karakter.`);
      if (baris.warna && baris.ukuran) {
        const kunci = kunciVarian(baris.warna, baris.ukuran);
        if (kunciTerpakai.has(kunci)) {
          errors.push(`Varian ${baris.warna} ukuran ${baris.ukuran} dimasukkan lebih dari sekali.`);
        }
        kunciTerpakai.add(kunci);
      }
    });
  }

  // Validasi gambar opsional (JPG/PNG/WebP, maksimal 2 MB).
  const fileGambar = formData.get('gambar');
  let gambarBaru = null;
  const adaFile = fileGambar && typeof fileGambar === 'object' && typeof fileGambar.arrayBuffer === 'function' && fileGambar.size > 0;

  if (adaFile) {
    if (fileGambar.size > 2 * 1024 * 1024) {
      errors.push('Ukuran gambar terlalu besar. Maksimal 2 MB.');
    } else {
      try {
        const buffer = Buffer.from(await fileGambar.arrayBuffer());
        const mime = deteksiMimeGambar(buffer);
        if (!mime) {
          errors.push('Format gambar harus JPG, PNG, atau WebP.');
        } else {
          gambarBaru = `data:${mime};base64,${buffer.toString('base64')}`;
        }
      } catch {
        errors.push('Gambar gagal diproses. Silakan coba lagi.');
      }
    }
  }

  let produkLama = null;
  let varianLama = [];
  try {
    if (modeUbah) {
      const cek = await query(
        'SELECT id_product, nama_produk, kategori, deskripsi, harga, gambar FROM products WHERE id_product = ?',
        [idProduk]
      );
      produkLama = cek.rows[0] || null;
      if (!produkLama) {
        errors.push('Produk tidak ditemukan.');
      } else {
        const cekVarian = await query(
          'SELECT id_variant, warna, ukuran FROM product_variants WHERE id_product = ? ORDER BY id_variant',
          [idProduk]
        );
        varianLama = cekVarian.rows;
      }
    }
  } catch (error) {
    console.error('Gagal membaca produk:', error?.message || error);
    return { errors: ['Produk belum bisa diproses karena database bermasalah. Silakan coba lagi.'] };
  }

  if (errors.length > 0) {
    return { errors };
  }

  const gambarFinal = gambarBaru || (modeUbah ? produkLama.gambar : '/assets/img/products/placeholder.svg');

  let idTersimpan = idProduk;
  try {
    const daftarToko = await query('SELECT id_store FROM stores ORDER BY id_store');

    idTersimpan = await withTransaction(async (tx) => {
      let idProdukAktif = idProduk;

      if (modeUbah) {
        await tx.execute({
          sql: 'UPDATE products SET nama_produk = ?, kategori = ?, deskripsi = ?, harga = ?, gambar = ? WHERE id_product = ?',
          args: [nama, kategori, deskripsi, hargaValid, gambarFinal, idProdukAktif],
        });
      } else {
        const insert = await tx.execute({
          sql: 'INSERT INTO products (nama_produk, kategori, deskripsi, harga, gambar) VALUES (?, ?, ?, ?, ?)',
          args: [nama, kategori, deskripsi, hargaValid, gambarFinal],
        });
        idProdukAktif = Number(insert.lastInsertRowid || 0) || (await idTerakhir(tx));
      }

      const petaVarianLama = new Map();
      for (const varian of varianLama) {
        petaVarianLama.set(kunciVarian(varian.warna, varian.ukuran), varian);
      }

      const idDipertahankan = new Set();
      for (const baris of barisVarian) {
        const kunci = kunciVarian(baris.warna, baris.ukuran);
        if (petaVarianLama.has(kunci)) {
          const lama = petaVarianLama.get(kunci);
          const idVarian = Number(lama.id_variant);
          idDipertahankan.add(idVarian);
          if (lama.warna !== baris.warna || lama.ukuran !== baris.ukuran) {
            await tx.execute({
              sql: 'UPDATE product_variants SET warna = ?, ukuran = ? WHERE id_variant = ? AND id_product = ?',
              args: [baris.warna, baris.ukuran, idVarian, idProdukAktif],
            });
          }
        } else {
          const insertVarian = await tx.execute({
            sql: 'INSERT INTO product_variants (id_product, warna, ukuran) VALUES (?, ?, ?)',
            args: [idProdukAktif, baris.warna, baris.ukuran],
          });
          const idVarianBaru = Number(insertVarian.lastInsertRowid || 0) || (await idTerakhir(tx));
          for (const toko of daftarToko.rows) {
            await tx.execute({
              sql: 'INSERT INTO inventory (id_variant, id_store, jumlah_stok) VALUES (?, ?, 0)',
              args: [idVarianBaru, Number(toko.id_store)],
            });
          }
        }
      }

      if (modeUbah) {
        for (const lama of varianLama) {
          const idVarianLama = Number(lama.id_variant);
          if (!idDipertahankan.has(idVarianLama)) {
            await tx.execute({ sql: 'DELETE FROM inventory WHERE id_variant = ?', args: [idVarianLama] });
            await tx.execute({
              sql: 'DELETE FROM product_variants WHERE id_variant = ? AND id_product = ?',
              args: [idVarianLama, idProdukAktif],
            });
          }
        }
      }

      return idProdukAktif;
    });
  } catch (error) {
    console.error('Gagal menyimpan produk:', error?.message || error);
    return { errors: ['Produk gagal disimpan karena kesalahan database. Silakan coba lagi.'] };
  }

  redirect(alamatPesan('/admin/produk', modeUbah ? 'Produk berhasil diperbarui.' : 'Produk berhasil ditambahkan.'));
}

export async function hapusProdukAction(formData) {
  await wajibAdmin();

  const idMentah = String(formData.get('id_product') ?? '');
  if (!/^\d+$/.test(idMentah) || parseInt(idMentah, 10) <= 0) {
    redirect(alamatPesan('/admin/produk', 'Produk yang ingin dihapus tidak ditemukan.'));
  }
  const idProduk = parseInt(idMentah, 10);

  let produk = null;
  try {
    const cek = await query('SELECT id_product, nama_produk FROM products WHERE id_product = ?', [idProduk]);
    produk = cek.rows[0] || null;
  } catch (error) {
    console.error('Gagal membaca produk yang akan dihapus:', error?.message || error);
    redirect(alamatPesan('/admin/produk', 'Produk belum bisa dihapus karena database bermasalah.'));
  }

  if (!produk) {
    redirect(alamatPesan('/admin/produk', 'Produk yang ingin dihapus tidak ditemukan.'));
  }

  try {
    await withTransaction(async (tx) => {
      await tx.execute({ sql: 'DELETE FROM outfit_recommendations WHERE id_product = ?', args: [idProduk] });
      await tx.execute({
        sql: 'DELETE FROM inventory WHERE id_variant IN (SELECT id_variant FROM product_variants WHERE id_product = ?)',
        args: [idProduk],
      });
      await tx.execute({ sql: 'DELETE FROM product_variants WHERE id_product = ?', args: [idProduk] });
      await tx.execute({ sql: 'DELETE FROM products WHERE id_product = ?', args: [idProduk] });
    });
  } catch (error) {
    console.error('Gagal menghapus produk:', error?.message || error);
    redirect(alamatPesan('/admin/produk', 'Produk gagal dihapus karena kesalahan database. Silakan coba lagi.'));
  }

  redirect(alamatPesan('/admin/produk', `Produk "${produk.nama_produk}" berhasil dihapus.`));
}

/* -------------------------------------------------------------------------- */
/* Stok                                                                       */
/* -------------------------------------------------------------------------- */

const MAKS_STOK = 1000000;

export async function simpanStokAction(payload) {
  await wajibAdmin();

  const idStore = Number(payload?.id_store);
  const stokInput = payload?.stok && typeof payload.stok === 'object' ? payload.stok : {};
  if (!Number.isInteger(idStore) || idStore <= 0) {
    return { errors: ['Toko yang dipilih tidak ditemukan.'] };
  }

  let daftarVarian;
  try {
    const cekToko = await query('SELECT id_store, nama_toko, lokasi FROM stores WHERE id_store = ?', [idStore]);
    if (!cekToko.rows[0]) return { errors: ['Toko yang dipilih tidak ditemukan.'] };

    const hasil = await query(
      `SELECT v.id_variant, p.nama_produk, v.warna, v.ukuran, COALESCE(i.jumlah_stok, 0) AS jumlah_stok
       FROM product_variants v
       JOIN products p ON p.id_product = v.id_product
       LEFT JOIN inventory i ON i.id_variant = v.id_variant AND i.id_store = ?
       ORDER BY v.id_variant`,
      [idStore]
    );
    daftarVarian = hasil.rows;
  } catch (error) {
    console.error('Gagal membaca stok:', error?.message || error);
    return { errors: ['Data stok belum bisa dimuat karena database bermasalah. Silakan coba lagi.'] };
  }

  if (!daftarVarian.length) {
    return { errors: ['Belum ada varian produk yang dapat diatur stoknya.'] };
  }

  const errors = [];
  const perubahan = new Map();
  let jumlahError = 0;

  for (const varian of daftarVarian) {
    const id = Number(varian.id_variant);
    const mentah = stokInput[String(id)] ?? stokInput[id] ?? '';
    const teks = typeof mentah === 'string' || typeof mentah === 'number' ? String(mentah).trim() : '';
    const valid = /^\d+$/.test(teks) ? parseInt(teks, 10) : NaN;

    if (!teks || Number.isNaN(valid) || valid < 0 || valid > MAKS_STOK) {
      jumlahError += 1;
      if (errors.length < 10) {
        errors.push(
          `Stok ${varian.nama_produk} (${varian.warna}, ukuran ${varian.ukuran}) harus berupa angka bulat 0 sampai 1.000.000.`
        );
      }
    } else {
      perubahan.set(id, valid);
    }
  }

  if (jumlahError > errors.length) {
    errors.push(`Masih ada ${jumlahError - errors.length} isian stok lain yang tidak valid.`);
  }
  if (errors.length > 0) {
    return { errors };
  }

  try {
    await withTransaction(async (tx) => {
      for (const varian of daftarVarian) {
        const id = Number(varian.id_variant);
        const jumlah = perubahan.get(id);
        await tx.execute({
          sql: `INSERT INTO inventory (id_variant, id_store, jumlah_stok)
                VALUES (?, ?, ?)
                ON CONFLICT(id_variant, id_store) DO UPDATE SET jumlah_stok = excluded.jumlah_stok`,
          args: [id, idStore, jumlah],
        });
      }
    });
  } catch (error) {
    console.error('Gagal menyimpan stok:', error?.message || error);
    return { errors: ['Stok gagal disimpan karena kesalahan database. Silakan coba lagi.'] };
  }

  redirect(alamatPesan(`/admin/stok?toko=${idStore}`, 'Stok toko berhasil diperbarui.'));
}
