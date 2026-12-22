# H&M Smart Shopping Assistant

Website katalog produk fashion dengan pengecekan stok toko dan rekomendasi outfit berbasis AI. Dibuat untuk proyek UAS mata kuliah **AI dalam Bisnis**.

Aplikasi ini **siap di-deploy ke Vercel** (Next.js + database Turso/libSQL + Gemini API). Tidak memerlukan XAMPP, PHP, atau server lokal.

> **Catatan:** Proyek mahasiswa, bukan situs resmi H&M. Data produk dan stok adalah data dummy. Seluruh produk di katalog memakai foto produk dari `id.hm.com` untuk keperluan demonstrasi. Semua gambar dapat diganti melalui halaman admin. Foto dari `id.hm.com` adalah milik H&M dan hanya untuk keperluan demo pendidikan, bukan untuk keperluan komersial.

---

## Fitur

### Halaman Customer (tanpa login)

- **Katalog Produk**
  - 9 produk dummy yang semuanya sudah memakai foto realistis: 4 atasan, 2 bawahan, 1 outer, dan 2 tas.
  - Kartu produk menampilkan gambar, nama, kategori, harga Rupiah, pilihan warna, pilihan ukuran, dan tombol **Lihat Detail**.
  - Pencarian berdasarkan nama produk serta filter kategori, warna, dan ukuran (bisa dikombinasikan).
- **Detail Produk**
  - Informasi produk dan deskripsi.
  - **Cek Stok**: pilih warna, ukuran, dan toko untuk melihat jumlah stok beserta status:

    | Jumlah stok | Status | Warna |
    |---:|---|---|
    | 0 | **Habis** | Merah |
    | 1–5 | **Stok Terbatas** | Kuning |
    | Lebih dari 5 | **Tersedia** | Hijau |

  - **Rekomendasi Outfit AI**: pilih gaya (Casual, Formal, Streetwear) dan tujuan (Kuliah, Bekerja, Hangout), lalu klik **Buat Rekomendasi**. Hasil berupa kartu produk pelengkap yang bisa diklik beserta alasan singkat dan penjelasan paduan.

### Halaman Admin (wajib login)

- **Login** dengan email dan password; password diverifikasi terhadap hash bcrypt di database dan akses memakai session cookie yang ditandatangani (HMAC).
- **Dashboard**: jumlah produk, total stok, dan daftar produk dengan stok menipis.
- **Kelola Produk**: tambah, ubah, hapus produk beserta varian warna dan ukuran serta gambar produk.
- **Kelola Stok**: pilih toko, ubah jumlah stok setiap varian di toko tersebut, lalu simpan.
- **Keluar**: menghapus session dan mengembalikan pengguna ke halaman login.

---

## Teknologi

| Bagian | Teknologi |
|---|---|
| Frontend & Backend | **Next.js 16** (App Router, React 19, Server Actions, Route Handlers) |
| Tampilan | **Bootstrap 5.3.3** (npm) + CSS kustom |
| Database | **Turso / libSQL** (SQLite cloud) melalui `@libsql/client` — otomatis memakai `local.db` saat pengembangan lokal |
| AI | **Gemini API** dipanggil dari server (Route Handler `/api/rekomendasi`) |
| Autentikasi | `bcryptjs` + cookie session HttpOnly bertanda tangan HMAC |
| Hosting | **Vercel** |

> Versi sebelumnya berbasis PHP native + MySQL. Karena Vercel tidak menjalankan PHP + MySQL secara native, seluruh aplikasi ditulis ulang ke Next.js + Turso agar bisa di-deploy langsung ke Vercel.

---

## Deploy ke Vercel

### 1. Siapkan database Turso

Pilih salah satu cara:

**Cara A — lewat Marketplace Vercel (paling mudah):**

1. Buka [vercel.com](https://vercel.com), buka project Anda.
2. Masuk ke tab **Storage** → **Create Database** / **Marketplace**.
3. Pilih **Turso**, lalu buat database dan hubungkan ke project.
4. Pastikan environment variable `TURSO_DATABASE_URL` dan `TURSO_AUTH_TOKEN` masuk ke project. Jika nama dari integrasi berbeda, salin nilainya ke dua nama tersebut di **Settings → Environment Variables**.

**Cara B — manual dari dashboard Turso:**

1. Daftar di [turso.tech](https://turso.tech) dan buat database (misalnya `hm-smart-shopping`).
2. Salin **Database URL** (`libsql://...`) dan buat **Auth Token**.
3. Masukkan keduanya ke environment variable Vercel seperti tabel di bawah.

### 2. Import repository ke Vercel

1. Buka [vercel.com/new](https://vercel.com/new), pilih repository GitHub `Amelia-0043/UAS_Amelia0043`.
2. Framework Preset akan terdeteksi otomatis sebagai **Next.js**.
3. Biarkan Build Command `npm run build`, Output default, Install Command default.

### 3. Isi Environment Variables

Buka **Project → Settings → Environment Variables**, lalu tambahkan:

| Nama | Wajib | Keterangan |
|---|---|---|
| `TURSO_DATABASE_URL` | Ya | URL database Turso, contoh `libsql://nama-db-anda.turso.io` |
| `TURSO_AUTH_TOKEN` | Ya | Token akses Turso |
| `GEMINI_API_KEY` | Ya untuk AI | API key Gemini dari Google AI Studio |
| `GEMINI_MODEL` | Opsional | Default `gemini-3.5-flash-lite` |
| `SESSION_SECRET` | Ya | String acak panjang (misalnya 64 karakter heksadesimal) untuk menandatangani cookie login admin |

Terapkan untuk environment **Production** (dan Preview jika diinginkan).

### 4. Deploy

Klik **Deploy** (atau **Redeploy** jika project sudah pernah dibuat). Setelah selesai, buka URL Vercel Anda.

- Saat halaman pertama kali dibuka, aplikasi otomatis membuat tabel dan mengisi data dummy (1 admin, 3 toko, 9 produk, 92 varian, 276 baris stok) ke database Turso.
- Login admin di `https://<domain-vercel-anda>/admin/login`.

> Jika environment variable ditambahkan **setelah** deploy, lakukan **Redeploy** agar nilai baru terbaca.

---

## Menjalankan di Lokal

Tidak perlu XAMPP. Cukup Node.js 20.9 atau lebih baru.

```bash
npm install
```

Buat file `.env.local` (salin dari `.env.example`):

```env
TURSO_DATABASE_URL=file:local.db
GEMINI_API_KEY=isi_api_key_gemini_anda
GEMINI_MODEL=gemini-3.5-flash-lite
SESSION_SECRET=ganti_dengan_string_acak_panjang
```

Jalankan:

```bash
npm run dev
```

Buka `http://localhost:3000`.

- Tanpa `TURSO_DATABASE_URL`, aplikasi otomatis memakai file `local.db` di folder proyek.
- Tabel dan data dummy dibuat otomatis saat pertama kali diakses.
- Untuk mereset data lokal: hentikan server, hapus `local.db`, lalu jalankan lagi.
- Untuk mode produksi lokal: `npm run build` lalu `npm run start`.

Di komputer ini juga tersedia shortcut Desktop **Buka H&M Smart Shopping Assistant** yang otomatis menjalankan server lokal (`http://127.0.0.1:3000/`) dan membuka browser.

---

## Akun Admin Dummy

| Email | Password |
|---|---|
| `admin@hmsmart.test` | `admin123` |

Password disimpan sebagai hash bcrypt, bukan teks biasa. Untuk penggunaan nyata, ganti password admin.

---

## Cara Menggunakan

### Customer

1. Buka halaman **Katalog** (`/`).
2. Cari produk atau gunakan filter kategori, warna, dan ukuran, lalu klik **Terapkan**. Klik **Reset** untuk menampilkan semua produk.
3. Klik **Lihat Detail** untuk membuka halaman `/produk/<id>`.
4. Di panel **Cek Stok**, pilih warna, ukuran, dan toko. Jumlah stok dan statusnya langsung diperbarui.
5. Di panel **Rekomendasi Outfit AI**, pilih **Gaya** dan **Tujuan**, lalu klik **Buat Rekomendasi**. Tunggu indikator loading, lalu lihat kartu produk pelengkap. Klik kartu untuk membuka detail produk tersebut.

### Admin

1. Buka `/admin/login` dan masuk dengan akun admin.
2. **Dashboard** menampilkan jumlah produk, total stok seluruh toko, dan daftar produk dengan stok menipis. Produk dianggap stok menipis jika total stok seluruh toko **50 unit atau kurang**.
3. **Kelola Produk**
   - Klik **Tambah Produk** (`/admin/produk/baru`) untuk menambah produk.
   - Isi nama, kategori, harga, deskripsi, gambar (opsional), serta varian warna dan ukuran. Klik **Tambah Varian** untuk menambah baris; ikon tempat sampah untuk menghapus baris.
   - Varian baru otomatis memiliki stok 0 di semua toko.
   - Saat mengubah produk: varian lama yang dipertahankan mempertahankan stoknya, varian baru mendapat stok 0, dan varian yang dihapus kehilangan stoknya.
   - Gambar yang diunggah harus **JPG, PNG, atau WebP, maksimal 2 MB**. Jika tidak diunggah, gambar placeholder dipakai. Gambar unggahan admin disimpan sebagai data URL di database (bukan di filesystem) sehingga tetap berfungsi di Vercel.
   - Tombol **Hapus** meminta konfirmasi dan menghapus produk beserta varian dan stoknya.
4. **Kelola Stok** (`/admin/stok`)
   - Pilih toko, lalu klik **Tampilkan Stok**.
   - Ubah jumlah stok pada kolom **Jumlah Stok** (angka bulat 0–1.000.000).
   - Klik **Simpan Perubahan**. Perubahan hanya berlaku untuk toko yang dipilih dan langsung terlihat di halaman publik.
5. Klik **Keluar** untuk logout.

---

## Aturan dan Alur Rekomendasi Outfit AI

1. Customer memilih produk, gaya, dan tujuan.
2. Server mengirim ke Gemini API:
   - produk yang dipilih (id, nama, kategori, warna, deskripsi),
   - preferensi gaya,
   - tujuan penggunaan,
   - seluruh daftar katalog: `id_product`, `nama_produk`, `kategori`, `warna`, `deskripsi`.
3. AI diminta hanya memilih produk dari daftar katalog dan menjawab dalam JSON:

   ```json
   {"items":[{"id_product":1,"alasan":"..."}],"penjelasan":"..."}
   ```

4. Server memvalidasi jawaban AI:
   - hanya item dengan `id_product` yang benar-benar ada di tabel `products` yang dipakai;
   - produk yang sedang dipilih tidak boleh muncul sebagai produk pelengkap;
   - duplikat diabaikan;
   - maksimal 4 produk pelengkap.
5. Hasil yang sudah tervalidasi disimpan ke tabel `outfit_recommendations`:

   | Kolom | Isi |
   |---|---|
   | `id_recommendation` | ID otomatis |
   | `id_user` | `NULL` (customer tanpa login) |
   | `id_product` | Produk yang dipilih customer |
   | `preferensi_gaya` | Casual / Formal / Streetwear |
   | `tujuan_penggunaan` | Kuliah / Bekerja / Hangout |
   | `hasil_rekomendasi` | JSON item tervalidasi + penjelasan |
   | `tanggal` | Waktu pembuatan (otomatis) |

6. Jika AI gagal (API key kosong/salah, kuota habis, gangguan sementara, jawaban tidak valid), website menampilkan pesan ramah dan **tidak** menyimpan baris baru. Untuk gangguan sementara dari Gemini (HTTP 500/502/503/504), server otomatis mencoba ulang sekali.

---

## Struktur Database

Database dibuat otomatis di Turso/libSQL (SQLite). Tabel:

| Tabel | Kolom | Keterangan |
|---|---|---|
| `users` | `id_user`, `nama`, `email`, `password`, `role` | Admin; password hash bcrypt |
| `products` | `id_product`, `nama_produk`, `kategori`, `deskripsi`, `harga`, `gambar` | Kategori: Atasan, Bawahan, Outer, Sepatu, Tas |
| `stores` | `id_store`, `nama_toko`, `lokasi` | 3 toko dummy |
| `product_variants` | `id_variant`, `id_product`, `warna`, `ukuran` | Kombinasi warna & ukuran unik per produk |
| `inventory` | `id_inventory`, `id_variant`, `id_store`, `jumlah_stok` | Stok per varian per toko |
| `outfit_recommendations` | `id_recommendation`, `id_user`, `id_product`, `preferensi_gaya`, `tujuan_penggunaan`, `hasil_rekomendasi`, `tanggal` | Riwayat hasil rekomendasi AI |

Data dummy awal:

- 1 akun admin, 3 toko (Toko Senayan – Jakarta Pusat, Toko Braga – Bandung, Toko Malioboro – Yogyakarta).
- 9 produk: 4 Atasan, 2 Bawahan, 1 Outer, 2 Tas (kategori Sepatu tetap tersedia untuk produk baru, tetapi belum ada produk dummy-nya).
- 92 varian dan 276 baris stok (75 Habis, 87 Stok Terbatas, 114 Tersedia).
- Total stok awal: **1.315** unit.
- Produk dengan stok menipis (total ≤ 50 unit): **Backpack Urban (26)** dan **Tote Bag Kanvas (49)**.

Data dummy terdapat di `lib/seed-data.json`; password admin di-hash saat seeding.

---

## Struktur Folder

```text
UAS_Amelia0043/
├── app/
│   ├── admin/
│   │   ├── (panel)/            # Halaman admin yang wajib login
│   │   │   ├── layout.jsx      # Proteksi login + menu admin
│   │   │   ├── page.jsx        # Dashboard
│   │   │   ├── produk/         # Daftar, tambah, ubah produk
│   │   │   └── stok/           # Kelola stok
│   │   ├── login/page.jsx      # Login admin
│   │   └── actions.js          # Server Actions (login, logout, CRUD, stok)
│   ├── api/
│   │   ├── rekomendasi/route.js # POST rekomendasi outfit AI
│   │   └── stok/route.js       # GET cek stok
│   ├── produk/[id]/page.jsx    # Detail produk, cek stok, AI
│   ├── globals.css             # Gaya tampilan
│   ├── icon.svg                # Favicon
│   ├── layout.jsx              # Layout utama (navbar + footer)
│   ├── not-found.jsx           # Halaman 404 ramah
│   └── page.jsx                # Katalog produk
├── components/                 # Komponen React (navbar, form, cek stok, AI, dll.)
├── lib/
│   ├── auth.js                 # Session cookie HMAC & proteksi admin
│   ├── db.js                   # Koneksi Turso/libSQL + auto-seed
│   ├── functions.js            # Format Rupiah, status stok, warna, ukuran
│   ├── rekomendasi.js          # Logika Gemini API & validasi hasil
│   └── seed-data.json          # Data dummy awal
├── public/assets/img/          # Foto produk & favicon
├── .env.example                # Contoh environment variable
├── .gitignore
├── jsconfig.json
├── next.config.mjs
├── package.json
├── package-lock.json
└── README.md
```

> Folder `.opencode/`, `.agents/`, dan `skills-lock.json` (jika ada) hanya berisi alat bantu AI assistant dan tidak ikut di-push ke GitHub.

### Sumber Gambar Demo

Seluruh 9 produk di katalog memakai foto produk dari `id.hm.com` (diunduh untuk keperluan demo lokal):

| Produk dummy | Foto dari id.hm.com |
|---|---|
| Kemeja Oxford Lengan Panjang | `https://id.hm.com/products/regular-fit-oxford-shirt-1257417011` |
| Kaos Katun Essential | `https://id.hm.com/products/slim-fit-t-shirt-0570002002` |
| Blouse Kerah Polos | `https://id.hm.com/products/cotton-poplin-shirt-1358194001` |
| Sweater Rajut Crewneck | `https://id.hm.com/products/regular-fit-rib-knit-cotton-jumper-1341533007` |
| Celana Chino Slim | `https://id.hm.com/products/relaxed-fit-cotton-chinos-1341417003` |
| Celana Bahan Pleated | `https://id.hm.com/products/loose-fit-pleated-tailored-trousers-1351577001` |
| Blazer Single Button | `https://id.hm.com/products/single-breasted-twill-blazer-1351408002` |
| Tote Bag Kanvas | `https://id.hm.com/products/tote-bag-1363789001` |
| Backpack Urban | `https://id.hm.com/products/roll-top-backpack-1328359003` |

Gambar `placeholder.svg` tetap tersedia sebagai cadangan untuk produk baru yang belum diunggah gambarnya. Semua gambar dapat diganti melalui menu **Kelola Produk**.

---

## Keamanan

- Semua query database memakai **prepared statement** (`execute` dengan argumen terpisah, bukan penggabungan string).
- React meng-escape semua output; tidak ada `dangerouslySetInnerHTML`.
- Validasi input di server: filter katalog, ID produk/varian/toko, kategori, harga, stok, varian duplikat, pilihan gaya/tujuan, dan file upload (cek ukuran + tanda tangan biner JPG/PNG/WebP).
- Semua aksi admin (login, logout, simpan/hapus produk, simpan stok) memakai **Next.js Server Actions** yang terlindungi pengecekan origin bawaan Next.js dan wajib session admin.
- Password admin di-hash dengan `bcryptjs`; session memakai cookie `HttpOnly`, `SameSite=Lax`, `Secure` di Vercel, dan ditandatangani HMAC SHA-256 dengan `SESSION_SECRET`.
- API rekomendasi hanya menerima `POST application/json` dari origin yang sama; input `id_product`, `gaya`, `tujuan` divalidasi.
- API key Gemini hanya ada di environment variable server dan tidak pernah dikirim ke browser.
- Tidak ada data pribadi customer yang dikumpulkan (`id_user` pada rekomendasi bernilai `NULL`).

---

## Checklist Pengujian Manual

### Katalog dan filter

- [ ] Halaman awal menampilkan **9 produk** dan pilihan kategori hanya Atasan, Bawahan, Outer, dan Tas.
- [ ] Cari `kemeja` → 1 produk (Kemeja Oxford Lengan Panjang).
- [ ] Filter **Kategori: Tas** → 2 produk (Tote Bag Kanvas dan Backpack Urban).
- [ ] Filter **Warna: Putih** → 3 produk.
- [ ] Filter **Ukuran: XL** → 4 produk.
- [ ] Kombinasi **Bawahan + Krem + 32** → 1 produk (Celana Chino Slim).
- [ ] Cari `tidakada` atau kombinasi yang tidak cocok → muncul pesan **Produk tidak ditemukan** dan tombol **Reset Filter**.

### Detail produk dan cek stok

Buka **Kemeja Oxford Lengan Panjang** (`/produk/1`):

| Warna | Ukuran | Toko | Hasil yang diharapkan |
|---|---|---|---|
| Putih | S | Toko Senayan | 14 — Tersedia (hijau) |
| Putih | M | Toko Braga | 4 — Stok Terbatas (kuning) |
| Putih | L | Toko Senayan | 0 — Habis (merah) |
| Biru Muda | XL | Toko Malioboro | 1 — Stok Terbatas (kuning) |
| Biru Muda | S | Toko Senayan | 5 — Stok Terbatas (kuning) |

Buka `/produk/999` → halaman **Produk tidak ditemukan** dengan tombol kembali ke katalog.

### Rekomendasi Outfit AI

- [ ] Dengan `GEMINI_API_KEY` terisi: pilih gaya & tujuan → klik **Buat Rekomendasi** → tombol menjadi **Memproses...** dan muncul spinner **"AI sedang menyusun rekomendasi outfit..."**.
- [ ] Hasil menampilkan penjelasan dan 2–4 kartu produk pelengkap berisi gambar, kategori, nama, harga, alasan, dan tautan **Lihat Detail**.
- [ ] Kartu dapat diklik dan membuka detail produk pelengkap.
- [ ] Produk yang sedang dipilih tidak muncul di kartu hasil.
- [ ] Tabel `outfit_recommendations` bertambah satu baris dengan `id_user` NULL, `id_product` sesuai, gaya & tujuan sesuai, `hasil_rekomendasi` JSON valid, dan `tanggal` terisi.
- [ ] Dengan API key kosong/salah atau internet mati: muncul pesan ramah dan tidak ada baris baru di database.

### Admin

- [ ] Buka `/admin` tanpa login → dialihkan ke `/admin/login`.
- [ ] Password salah → pesan *"Email atau password salah."*
- [ ] Login `admin@hmsmart.test` / `admin123` → Dashboard menampilkan **9** produk, total stok **1.315**, dan 2 produk stok menipis (Backpack Urban dan Tote Bag Kanvas).
- [ ] **Kelola Produk**: tambah produk + beberapa varian + gambar → muncul di daftar; total stok awalnya 0.
- [ ] Validasi: field kosong, harga negatif, varian duplikat, file gambar palsu, atau file > 2 MB → ditolak dengan pesan kesalahan.
- [ ] **Ubah** produk: tambah varian (stok 0), hapus varian (stok hilang), varian lama mempertahankan stok; ganti gambar.
- [ ] **Hapus** produk → muncul konfirmasi; setelah disetujui produk, varian, stok, dan rekomendasinya terhapus.
- [ ] **Kelola Stok**: pilih toko, ubah stok, simpan → nilai berubah; cek di halaman publik detail produk. Nilai negatif/teks/lebih dari 1.000.000 ditolak dan tidak ada perubahan tersimpan.
- [ ] **Keluar** → dialihkan ke login dengan pesan *"Anda telah keluar dari halaman admin."*; halaman admin tidak bisa dibuka lagi.

### Tampilan

- [ ] Di HP (sekitar 390 px): navbar menjadi menu hamburger; filter dan kartu tersusun ke bawah; panel AI dan kartu hasil satu kolom.
- [ ] Di desktop: katalog 4 kolom, halaman detail 2 kolom, panel AI menampilkan kartu hasil dalam satu baris.
- [ ] Tidak ada halaman yang melebar ke samping.

---

## Troubleshooting

| Masalah | Penyebab dan solusi |
|---|---|
| Di Vercel katalog kosong / login gagal karena database | Pastikan `TURSO_DATABASE_URL` dan `TURSO_AUTH_TOKEN` sudah diisi di **Settings → Environment Variables**, lalu **Redeploy**. Cek log fungsi di tab **Logs** Vercel. |
| Build Vercel gagal | Pastikan repository memakai `package.json` dan `package-lock.json` dari versi Next.js ini, Node.js 20.9+ (Vercel default sudah memenuhi), lalu lihat pesan build di Vercel. |
| *"Rekomendasi AI belum tersedia karena konfigurasi API belum lengkap"* | Isi environment variable `GEMINI_API_KEY` di Vercel (atau `.env.local` saat lokal), lalu redeploy/restart. |
| *"Layanan AI tidak dapat dihubungi"* | Periksa koneksi internet server/hosting. Di lokal pastikan jaringan tidak memblokir `generativelanguage.googleapis.com`. |
| *"Konfigurasi API tidak valid"* atau *"model AI tidak ditemukan"* | Periksa `GEMINI_API_KEY` dan `GEMINI_MODEL`. Default `gemini-3.5-flash-lite`; jika tidak tersedia untuk akun Anda, ganti dengan model Gemini lain yang tersedia. |
| *"Layanan AI sedang sibuk atau kuota habis"* | Kuota/rate limit Gemini sedang tercapai. Tunggu beberapa saat lalu coba lagi. |
| Upload gambar gagal | Pastikan format JPG/PNG/WebP, ukuran maksimal 2 MB, dan file benar-benar gambar. |
| Gambar produk tidak berubah setelah diganti | Lakukan refresh paksa (`Ctrl+F5`) karena browser mungkin menyimpan cache. |
| Ingin mereset data lokal | Hentikan server, hapus `local.db`, lalu jalankan lagi. Untuk Turso, buat database baru atau hapus tabel lalu redeploy. |
| Ingin mengganti password admin | Buat hash bcrypt baru, lalu perbarui kolom `password` pada tabel `users` di database. |

---

## Catatan Pengujian

- Katalog, filter, cek stok, login admin, proteksi session, kelola produk (termasuk upload gambar), kelola stok, penghapusan data, dan logout telah diuji otomatis serta melalui browser pada ukuran layar 320–1920 px.
- Alur rekomendasi AI telah diuji menggunakan server Gemini tiruan dan langsung ke Gemini API dengan model `gemini-3.5-flash-lite`.
- Build produksi `npm run build` berhasil dan seluruh halaman berjalan sebagai server-rendered/dynamic routes yang kompatibel dengan Vercel.
