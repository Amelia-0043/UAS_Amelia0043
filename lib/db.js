import { createClient } from '@libsql/client';
import bcrypt from 'bcryptjs';
import seedData from './seed-data.json';

/**
 * Database memakai libSQL/SQLite.
 * - Di Vercel : isi env TURSO_DATABASE_URL (libsql://...) dan TURSO_AUTH_TOKEN.
 * - Di lokal  : tanpa env, otomatis memakai file local.db di folder proyek.
 * Tabel dan data dummy dibuat otomatis saat pertama kali terhubung.
 */

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id_user INTEGER PRIMARY KEY AUTOINCREMENT,
    nama TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'admin'
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id_product INTEGER PRIMARY KEY AUTOINCREMENT,
    nama_produk TEXT NOT NULL,
    kategori TEXT NOT NULL CHECK (kategori IN ('Atasan', 'Bawahan', 'Outer', 'Sepatu', 'Tas')),
    deskripsi TEXT NOT NULL,
    harga INTEGER NOT NULL CHECK (harga >= 0),
    gambar TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS stores (
    id_store INTEGER PRIMARY KEY AUTOINCREMENT,
    nama_toko TEXT NOT NULL,
    lokasi TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS product_variants (
    id_variant INTEGER PRIMARY KEY AUTOINCREMENT,
    id_product INTEGER NOT NULL REFERENCES products(id_product) ON DELETE CASCADE,
    warna TEXT NOT NULL COLLATE NOCASE,
    ukuran TEXT NOT NULL COLLATE NOCASE,
    UNIQUE (id_product, warna, ukuran)
  )`,
  `CREATE TABLE IF NOT EXISTS inventory (
    id_inventory INTEGER PRIMARY KEY AUTOINCREMENT,
    id_variant INTEGER NOT NULL REFERENCES product_variants(id_variant) ON DELETE CASCADE,
    id_store INTEGER NOT NULL REFERENCES stores(id_store) ON DELETE CASCADE,
    jumlah_stok INTEGER NOT NULL DEFAULT 0 CHECK (jumlah_stok >= 0),
    UNIQUE (id_variant, id_store)
  )`,
  `CREATE TABLE IF NOT EXISTS outfit_recommendations (
    id_recommendation INTEGER PRIMARY KEY AUTOINCREMENT,
    id_user INTEGER REFERENCES users(id_user) ON DELETE SET NULL,
    id_product INTEGER NOT NULL REFERENCES products(id_product) ON DELETE CASCADE,
    preferensi_gaya TEXT NOT NULL,
    tujuan_penggunaan TEXT NOT NULL,
    hasil_rekomendasi TEXT NOT NULL,
    tanggal TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  'CREATE INDEX IF NOT EXISTS idx_products_kategori ON products(kategori)',
  'CREATE INDEX IF NOT EXISTS idx_varian_produk ON product_variants(id_product)',
  'CREATE INDEX IF NOT EXISTS idx_inventory_toko ON inventory(id_store)',
  'CREATE INDEX IF NOT EXISTS idx_rekomendasi_produk ON outfit_recommendations(id_product)',
];

let dbClient = null;
let initPromise = null;

function buatKlien() {
  let url = (process.env.TURSO_DATABASE_URL || '').trim();
  const authToken = (process.env.TURSO_AUTH_TOKEN || '').trim();

  if (!url) {
    if (process.env.VERCEL) {
      throw new Error('Database belum dikonfigurasi. Tambahkan environment variable TURSO_DATABASE_URL dan TURSO_AUTH_TOKEN di Vercel.');
    }
    url = 'file:local.db';
  }

  return createClient({
    url,
    authToken: authToken || undefined,
  });
}

async function siapkanDatabase(db) {
  try {
    await db.execute('PRAGMA foreign_keys = ON');
  } catch {
    // Sebagian endpoint libSQL jarak jauh tidak mendukung PRAGMA ini.
  }

  for (const sql of SCHEMA) {
    await db.execute(sql);
  }

  const cek = await db.execute('SELECT COUNT(*) AS jumlah FROM products');
  const jumlahProduk = Number(cek.rows[0]?.jumlah ?? 0);
  if (jumlahProduk > 0) {
    return;
  }

  // Seed data dummy awal (1 admin, 3 toko, 9 produk, 92 varian, 276 baris stok).
  const hashAdmin = bcrypt.hashSync('admin123', 10);
  const statements = [];

  statements.push({
    sql: 'INSERT OR IGNORE INTO users (id_user, nama, email, password, role) VALUES (?, ?, ?, ?, ?)',
    args: [1, 'Admin H&M Assistant', 'admin@hmsmart.test', hashAdmin, 'admin'],
  });

  for (const toko of seedData.stores) {
    statements.push({
      sql: 'INSERT OR IGNORE INTO stores (id_store, nama_toko, lokasi) VALUES (?, ?, ?)',
      args: [toko.id_store, toko.nama_toko, toko.lokasi],
    });
  }

  for (const produk of seedData.products) {
    statements.push({
      sql: 'INSERT OR IGNORE INTO products (id_product, nama_produk, kategori, deskripsi, harga, gambar) VALUES (?, ?, ?, ?, ?, ?)',
      args: [
        produk.id_product,
        produk.nama_produk,
        produk.kategori,
        produk.deskripsi,
        Number(produk.harga),
        produk.gambar.startsWith('/') ? produk.gambar : '/' + produk.gambar,
      ],
    });
  }

  for (const varian of seedData.product_variants) {
    statements.push({
      sql: 'INSERT OR IGNORE INTO product_variants (id_variant, id_product, warna, ukuran) VALUES (?, ?, ?, ?)',
      args: [varian.id_variant, varian.id_product, varian.warna, varian.ukuran],
    });
  }

  for (const stok of seedData.inventory) {
    statements.push({
      sql: 'INSERT OR IGNORE INTO inventory (id_inventory, id_variant, id_store, jumlah_stok) VALUES (?, ?, ?, ?)',
      args: [stok.id_inventory, stok.id_variant, stok.id_store, Number(stok.jumlah_stok)],
    });
  }

  await db.batch(statements, 'write');
}

/** Mengembalikan klien database yang sudah siap (tabel + data dummy tersedia). */
export async function getDb() {
  if (!dbClient) {
    dbClient = buatKlien();
  }
  if (!initPromise) {
    initPromise = siapkanDatabase(dbClient).catch((error) => {
      initPromise = null;
      throw error;
    });
  }
  await initPromise;
  return dbClient;
}

/** Menjalankan satu query dengan prepared statement. */
export async function query(sql, args = []) {
  const db = await getDb();
  return db.execute({ sql, args });
}

/** Menjalankan beberapa query tulis dalam satu transaksi. */
export async function withTransaction(callback) {
  const db = await getDb();
  const tx = await db.transaction('write');
  try {
    const hasil = await callback(tx);
    await tx.commit();
    return hasil;
  } catch (error) {
    try {
      await tx.rollback();
    } catch {
      // Abaikan error rollback.
    }
    throw error;
  }
}

export async function lastInsertId(result) {
  if (result?.lastInsertRowid !== undefined && result?.lastInsertRowid !== null) {
    return Number(result.lastInsertRowid);
  }
  const cek = await query('SELECT last_insert_rowid() AS id');
  return Number(cek.rows[0]?.id ?? 0);
}
