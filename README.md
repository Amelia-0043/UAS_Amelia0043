# H&M Smart Shopping Assistant

Website katalog produk fashion dengan pengecekan stok toko dan rekomendasi outfit berbasis AI. Dibuat untuk proyek UAS mata kuliah **AI dalam Bisnis**.

> **Catatan:** Proyek mahasiswa, bukan situs resmi H&M. Data produk dan stok adalah data dummy. Seluruh produk di katalog saat ini memakai foto produk dari `id.hm.com` untuk keperluan demonstrasi. Semua gambar produk dapat diganti melalui halaman admin. Foto dari `id.hm.com` adalah milik H&M dan hanya untuk keperluan demo pendidikan, bukan untuk keperluan komersial.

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

- **Login** dengan email dan password; password diverifikasi terhadap hash di database dan akses memakai session.
- **Dashboard**: jumlah produk, total stok, dan daftar produk dengan stok menipis.
- **Kelola Produk**: tambah, ubah, hapus produk beserta varian warna dan ukuran serta gambar produk.
- **Kelola Stok**: pilih toko, ubah jumlah stok setiap varian di toko tersebut, lalu simpan.
- **Keluar**: menghapus session dan mengembalikan pengguna ke halaman login.

---

## Teknologi

- **Frontend:** HTML, CSS, JavaScript, Bootstrap 5.3.3 (disimpan lokal di `assets/vendor/bootstrap/`, tidak membutuhkan CDN).
- **Backend:** PHP native (tanpa framework) dengan PDO.
- **Database:** MySQL/MariaDB. Diuji pada PHP 8.1.10 dan MySQL 8.0.30 (Laragon); sintaks SQL kompatibel dengan MySQL/MariaDB bawaan XAMPP.
- **AI:** Gemini API, dipanggil dari PHP menggunakan cURL. API key dan nama model disimpan di `config.php` (tidak pernah ditaruh di JavaScript).

---

## Struktur Folder

```text
UAS_Amelia0043/
├── admin/                      # Halaman admin (wajib login)
│   ├── _flash.php              # Penampil pesan flash
│   ├── _nav.php                # Menu tab admin (di bawah navbar utama)
│   ├── index.php               # Dashboard
│   ├── login.php               # Login admin
│   ├── logout.php              # Logout (POST + CSRF)
│   ├── produk.php              # Daftar produk
│   ├── produk_form.php         # Form tambah / ubah produk
│   ├── produk_hapus.php        # Proses hapus produk
│   └── stok.php                # Kelola stok per toko
├── api/
│   ├── rekomendasi.php         # Endpoint POST JSON rekomendasi outfit AI
│   └── stok.php                # Endpoint GET JSON cek stok
├── assets/
│   ├── css/style.css           # Gaya tampilan utama
│   ├── img/favicon.svg
│   ├── img/products/           # 9 foto produk JPG + placeholder.svg (cadangan)
│   ├── js/
│   │   ├── admin-produk.js     # Tambah/hapus baris varian & nama file gambar
│   │   ├── produk.js           # Cek stok pada halaman detail
│   │   └── rekomendasi.js      # Permintaan & tampilan rekomendasi AI
│   └── vendor/bootstrap/       # Bootstrap 5.3.3 (CSS & JS)
├── config/
│   └── database.php            # Koneksi PDO
├── includes/
│   ├── auth.php                # Session, CSRF, flash, login admin
│   ├── footer.php              # Footer + pemuatan script
│   ├── functions.php           # Fungsi bantu (escape, Rupiah, status stok, dll.)
│   ├── header.php              # Navbar utama
│   └── rekomendasi.php         # Logika Gemini API, validasi, simpan hasil
├── uploads/
│   └── products/               # Tempat gambar yang diunggah admin
├── .gitignore                  # Mengabaikan config.php dan file upload
├── config.php                  # Konfigurasi lokal (DB + API key Gemini)
├── config.example.php          # Contoh konfigurasi
├── database.sql                # Struktur database + data dummy
├── index.php                   # Katalog produk (halaman utama)
├── produk.php                  # Detail produk, cek stok, rekomendasi AI
└── README.md
```

> Folder `.opencode/`, `.agents/`, dan `skills-lock.json` (jika ada) hanya berisi alat bantu AI assistant dan **tidak diperlukan** untuk menjalankan website.

### Sumber Gambar Demo

Seluruh 9 produk yang ada di katalog memakai foto produk dari `id.hm.com` (diunduh untuk keperluan demo lokal):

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

Produk katalog yang belum memiliki foto realistis sudah dihapus, sehingga saat ini hanya 9 produk tersebut yang tampil. File `placeholder.svg` tetap disimpan sebagai gambar cadangan jika admin menambahkan produk baru tanpa mengunggah gambar. Semua gambar dapat diganti melalui menu **Kelola Produk** di halaman admin.

---

## Kebutuhan Sistem

- **XAMPP** dengan Apache, MySQL/MariaDB, dan PHP **8.1 atau lebih baru**.
- Ekstensi PHP: `pdo_mysql`, `curl`, `openssl`, `mbstring`, `fileinfo` (umumnya sudah aktif di XAMPP).
- Browser modern (Chrome, Edge, Firefox, atau Safari).
- Koneksi internet dan **API key Gemini** untuk fitur Rekomendasi Outfit AI.

---

## Cara Instalasi

### 1. Salin folder proyek

Salin folder proyek ke:

```text
C:\xampp\htdocs\UAS_Amelia0043
```

Jika nama foldernya berbeda, sesuaikan alamat URL saat membuka website.

### 2. Jalankan Apache dan MySQL

Buka **XAMPP Control Panel**, lalu klik **Start** pada **Apache** dan **MySQL**.

### 3. Impor database

1. Buka `http://localhost/phpmyadmin`.
2. Pilih tab **Import**.
3. Pilih file `database.sql` dari folder proyek.
4. Klik **Go / Kirim**.

File `database.sql` otomatis:

- membuat database `hm_smart_shopping`,
- membuat 6 tabel,
- mengisi data dummy (1 admin, 3 toko, 9 produk, varian, dan stok).

Alternatif lewat Command Prompt (jalankan dari folder proyek):

```bat
C:\xampp\mysql\bin\mysql -u root < database.sql
```

> **Perhatian:** Mengimpor ulang `database.sql` akan **menghapus dan membuat ulang** tabel, sehingga seluruh perubahan data (produk, stok, rekomendasi) kembali ke data dummy awal. File gambar yang sudah diunggah ke `uploads/products/` tidak ikut terhapus; hapus manual jika perlu.

### 4. Atur `config.php`

Buka file `config.php`, lalu sesuaikan pengaturan database dan Gemini API:

```php
'db' => [
    'host'    => '127.0.0.1',
    'port'    => 3306,
    'name'    => 'hm_smart_shopping',
    'user'    => 'root',
    'pass'    => '',
    'charset' => 'utf8mb4',
],

'gemini' => [
    'api_key' => '',
    'model'   => 'gemini-3.5-flash-lite',
],
```

- Default XAMPP: user `root` tanpa password. Jika MySQL Anda memakai password, isi `pass`.
- `config.example.php` disediakan sebagai contoh.
- **Jangan membagikan atau meng-commit `config.php`** karena berisi API key. File ini sudah masuk `.gitignore`.

### 5. Isi API key Gemini (untuk fitur AI)

1. Buat API key di Google AI Studio: `https://aistudio.google.com/app/apikey`.
2. Salin API key ke `config.php` pada bagian `gemini.api_key`:

   ```php
   'gemini' => [
       'api_key' => 'ISI_API_KEY_GEMINI_ANDA',
       'model'   => 'gemini-3.5-flash-lite',
   ],
   ```

3. Simpan file. Tidak perlu mengubah JavaScript.
4. Jika model `gemini-3.5-flash-lite` tidak tersedia untuk API key Anda, ganti `model` dengan model Gemini lain yang tersedia dan mendukung output JSON (daftar model dapat dilihat melalui Gemini API `models`).

> Jika API key belum diisi, website tetap berjalan normal. Tombol **Buat Rekomendasi** akan menampilkan pesan ramah bahwa konfigurasi API belum lengkap.

### 6. Pastikan folder upload dapat ditulis

Folder `uploads/products/` harus dapat ditulis oleh Apache/PHP. Di Windows umumnya sudah bisa. Jika belum ada, folder akan dibuat otomatis saat admin mengunggah gambar.

### 7. Buka website

Buka browser dan akses:

```text
http://localhost/UAS_Amelia0043/
```

Halaman login admin:

```text
http://localhost/UAS_Amelia0043/admin/login.php
```

---

## Akun Admin Dummy

| Email | Password |
|---|---|
| `admin@hmsmart.test` | `admin123` |

Password disimpan sebagai hash (bcrypt) di database, bukan teks biasa. Untuk penggunaan di luar demo, ganti password admin dengan hash baru dari `password_hash()`.

---

## Cara Menggunakan

### Customer

1. Buka halaman **Katalog**.
2. Cari produk berdasarkan nama atau gunakan filter kategori, warna, dan ukuran, lalu klik **Terapkan**. Klik **Reset** untuk menampilkan semua produk.
3. Klik **Lihat Detail** pada produk untuk membuka halaman detail.
4. Di panel **Cek Stok**, pilih warna, ukuran, dan toko. Jumlah stok dan statusnya langsung diperbarui.
5. Di panel **Rekomendasi Outfit AI**, pilih **Gaya** dan **Tujuan**, lalu klik **Buat Rekomendasi**. Tunggu indikator loading, lalu lihat kartu produk pelengkap. Klik kartu untuk membuka detail produk tersebut.

### Admin

1. Klik **Login Admin** di navbar, lalu masuk dengan akun admin.
2. **Dashboard** menampilkan jumlah produk, total stok seluruh toko, dan daftar produk dengan stok menipis. Produk dianggap stok menipis jika total stok seluruh toko **50 unit atau kurang**; keterangan juga menunjukkan berapa lokasi varian-toko yang habis dan terbatas.
3. **Kelola Produk**
   - Klik **Tambah Produk** untuk menambah produk baru.
   - Isi nama, kategori, harga, deskripsi, gambar (opsional), serta varian warna dan ukuran. Klik **Tambah Varian** untuk menambah baris varian; ikon tempat sampah untuk menghapus baris.
   - Varian baru otomatis memiliki stok 0 di semua toko.
   - Saat mengubah produk: varian lama yang dipertahankan mempertahankan stoknya, varian baru mendapat stok 0, dan varian yang dihapus dari daftar akan kehilangan stoknya.
   - Gambar yang diunggah harus **JPG, PNG, atau WebP, maksimal 2 MB**. Jika tidak diunggah, gambar placeholder dipakai.
   - Tombol **Hapus** meminta konfirmasi dan menghapus produk beserta varian dan stoknya.
4. **Kelola Stok**
   - Pilih toko, lalu klik **Tampilkan Stok**.
   - Ubah jumlah stok pada kolom **Jumlah Stok** (angka bulat 0–1.000.000).
   - Klik **Simpan Perubahan**. Perubahan hanya berlaku untuk toko yang dipilih dan langsung terlihat di halaman publik.
5. Klik **Keluar** untuk logout.

---

## Aturan dan Alur Rekomendasi Outfit AI

1. Customer memilih produk, gaya, dan tujuan.
2. PHP mengirim ke Gemini API:
   - produk yang dipilih (id, nama, kategori, warna, deskripsi),
   - preferensi gaya,
   - tujuan penggunaan,
   - seluruh daftar katalog: `id_product`, `nama_produk`, `kategori`, `warna`, `deskripsi`.
3. AI diminta hanya memilih produk dari daftar katalog dan menjawab dalam JSON:

   ```json
   {"items":[{"id_product":1,"alasan":"..."}],"penjelasan":"..."}
   ```

4. PHP memvalidasi jawaban AI:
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

6. Jika AI gagal (API key kosong/salah, kuota habis, koneksi bermasalah, jawaban tidak valid), website menampilkan pesan ramah dan **tidak** menyimpan baris baru.

---

## Struktur Database

Database: `hm_smart_shopping`

| Tabel | Kolom | Keterangan |
|---|---|---|
| `users` | `id_user`, `nama`, `email`, `password`, `role` | Admin; password dalam bentuk hash |
| `products` | `id_product`, `nama_produk`, `kategori`, `deskripsi`, `harga`, `gambar` | Kategori: Atasan, Bawahan, Outer, Sepatu, Tas |
| `stores` | `id_store`, `nama_toko`, `lokasi` | 3 toko dummy |
| `product_variants` | `id_variant`, `id_product`, `warna`, `ukuran` | Kombinasi warna & ukuran unik per produk |
| `inventory` | `id_inventory`, `id_variant`, `id_store`, `jumlah_stok` | Stok per varian per toko |
| `outfit_recommendations` | `id_recommendation`, `id_user`, `id_product`, `preferensi_gaya`, `tujuan_penggunaan`, `hasil_rekomendasi`, `tanggal` | Riwayat hasil rekomendasi AI |

Data dummy awal:

- 1 akun admin, 3 toko (Toko Senayan – Jakarta Pusat, Toko Braga – Bandung, Toko Malioboro – Yogyakarta).
- 9 produk: 4 Atasan, 2 Bawahan, 1 Outer, 2 Tas (kategori Sepatu tetap tersedia di struktur database untuk produk baru, tetapi belum ada produk dummy-nya).
- 92 varian dan 276 baris stok (75 Habis, 87 Stok Terbatas, 114 Tersedia).
- Total stok awal: **1.315** unit.
- Produk dengan stok menipis (total ≤ 50 unit): **Backpack Urban (26)** dan **Tote Bag Kanvas (49)**.

---

## Keamanan

- Semua query memakai **prepared statement** PDO (`ATTR_EMULATE_PREPARES => false`).
- Semua output di-escape dengan `htmlspecialchars`; data dari API ditampilkan memakai `textContent`.
- Validasi input di server: filter katalog, ID produk/varian/toko, kategori, harga, stok, varian duplikat, pilihan gaya/tujuan, dan file upload.
- Semua form POST memakai **CSRF token**: login, logout, simpan/hapus produk, simpan stok, dan permintaan rekomendasi AI.
- Password admin di-hash dengan `password_hash()` dan dicek dengan `password_verify()`.
- Session ID dibuat ulang setelah login; cookie session memakai `HttpOnly` dan `SameSite=Lax`; halaman admin memakai `Cache-Control: no-store`; logout menghapus session dan cookie.
- Upload gambar divalidasi tipe MIME asli (`finfo`), ukuran, dan `getimagesize`; nama file dibuat acak; folder upload diabaikan oleh Git.
- API key Gemini hanya ada di `config.php` sisi server dan dikirim melalui header `x-goog-api-key`, tidak pernah lewat JavaScript atau URL.
- Tidak ada data pribadi customer yang dikumpulkan (`id_user` pada rekomendasi bernilai `NULL`).

---

## Checklist Pengujian Manual

### Katalog dan filter

- [ ] Halaman awal menampilkan **9 produk** dan pilihan kategori hanya Atasan, Bawahan, Outer, dan Tas.
- [ ] Cari `kemeja` → 1 produk (Kemeja Oxford Lengan Panjang).
- [ ] Filter **Kategori: Tas** → 2 produk (Tote Bag Kanvas dan Backpack Urban).
- [ ] Filter **Warna: Putih** → 3 produk (Kemeja Oxford Lengan Panjang, Kaos Katun Essential, Blouse Kerah Polos).
- [ ] Filter **Ukuran: XL** → 4 produk.
- [ ] Kombinasi **Bawahan + Krem + 32** → 1 produk (Celana Chino Slim).
- [ ] Cari `tidakada` atau kombinasi yang tidak cocok → muncul pesan **Produk tidak ditemukan** dan tombol **Reset Filter**.

### Detail produk dan cek stok

Buka **Kemeja Oxford Lengan Panjang**:

| Warna | Ukuran | Toko | Hasil yang diharapkan |
|---|---|---|---|
| Putih | S | Toko Senayan | 14 — Tersedia (hijau) |
| Putih | M | Toko Braga | 4 — Stok Terbatas (kuning) |
| Putih | L | Toko Senayan | 0 — Habis (merah) |
| Biru Muda | XL | Toko Malioboro | 1 — Stok Terbatas (kuning) |
| Biru Muda | S | Toko Senayan | 5 — Stok Terbatas (kuning) |

Buka `produk.php?id=999` → halaman **Produk tidak ditemukan** dengan tombol kembali ke katalog.

### Rekomendasi Outfit AI

- [ ] Dengan API key terisi: pilih gaya & tujuan → klik **Buat Rekomendasi** → tombol menjadi **Memproses...**, muncul spinner **"AI sedang menyusun rekomendasi outfit..."**.
- [ ] Hasil menampilkan penjelasan dan 2–4 kartu produk pelengkap berisi gambar, kategori, nama, harga, alasan, dan tautan **Lihat Detail**.
- [ ] Kartu dapat diklik dan membuka detail produk pelengkap.
- [ ] Produk yang sedang dipilih tidak muncul di kartu hasil.
- [ ] Tabel `outfit_recommendations` bertambah satu baris dengan `id_user` NULL, `id_product` sesuai, gaya & tujuan sesuai, `hasil_rekomendasi` JSON valid, dan `tanggal` terisi.
- [ ] Dengan API key kosong/salah atau internet mati: muncul pesan ramah dan tidak ada baris baru di database.

### Admin

- [ ] Halaman `admin/index.php` tanpa login → dialihkan ke `admin/login.php`.
- [ ] Password salah → pesan *"Email atau password salah."*
- [ ] Login `admin@hmsmart.test` / `admin123` → Dashboard menampilkan **9** produk, total stok **1.315**, dan 2 produk stok menipis (Backpack Urban dan Tote Bag Kanvas).
- [ ] **Kelola Produk**: tambah produk + beberapa varian + gambar → muncul di daftar; total stok awalnya 0.
- [ ] Validasi: field kosong, harga negatif, varian duplikat, file gambar palsu/SVG, atau file > 2 MB → ditolak dengan pesan kesalahan.
- [ ] **Ubah** produk: tambah varian (stok 0), hapus varian (stok hilang), varian lama mempertahankan stok; ganti gambar (file lama terhapus).
- [ ] **Hapus** produk → muncul konfirmasi; setelah disetujui produk, varian, stok, dan gambar unggahannya terhapus.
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
| *"Koneksi database gagal..."* | Pastikan MySQL berjalan di XAMPP, `database.sql` sudah diimpor, dan `host`, `port`, `name`, `user`, `pass` di `config.php` benar. |
| Halaman tampil tanpa CSS atau gambar | Pastikan membuka lewat `http://localhost/UAS_Amelia0043/` (bukan klik dua kali file `index.php`), dan nama folder sesuai URL. |
| Login admin gagal | Gunakan email `admin@hmsmart.test` dan password `admin123` (perhatikan huruf besar/kecil). Jika data pernah diubah, impor ulang `database.sql`. |
| *"Rekomendasi AI belum tersedia karena konfigurasi API belum lengkap"* | Isi `gemini.api_key` di `config.php` dengan API key Gemini yang valid. |
| *"Layanan AI tidak dapat dihubungi"* | Periksa koneksi internet, pastikan ekstensi PHP `curl` dan `openssl` aktif di `php.ini`, dan tidak ada firewall/proxy yang memblokir. |
| *"Konfigurasi API tidak valid"* atau *"model AI tidak ditemukan"* | Periksa kembali API key dan nama model di `config.php`. Pastikan model tersedia untuk API key tersebut. |
| *"Layanan AI sedang sibuk atau kuota habis"* | Kuota Gemini sedang habis atau terkena rate limit. Tunggu beberapa saat lalu coba lagi. |
| Upload gambar gagal | Pastikan format JPG/PNG/WebP, ukuran maksimal 2 MB, folder `uploads/products/` dapat ditulis, dan `upload_max_filesize`/`post_max_size` PHP mencukupi. |
| Gambar produk tidak berubah setelah diganti | Lakukan refresh paksa (`Ctrl+F5`) karena browser mungkin masih menyimpan gambar lama di cache. |
| Ingin mengembalikan data dummy | Impor ulang `database.sql`, lalu hapus file gambar uji di `uploads/products/` (sisakan `.gitkeep`). |
| Login terasa tidak konsisten | Gunakan alamat host yang sama (selalu `localhost` atau selalu `127.0.0.1`) agar cookie session berlaku. |

---

## Catatan Pengujian

- Alur katalog, filter, cek stok, login admin, proteksi session, CSRF, kelola produk, kelola stok, dan penghapusan data telah diuji otomatis serta melalui browser pada berbagai ukuran layar (320–1920 px).
- Alur rekomendasi AI (payload ke Gemini, parsing JSON, validasi `id_product`, penyimpanan ke database, indikator loading, dan pesan gagal) telah diuji menggunakan server Gemini tiruan dan **langsung ke Gemini API** dengan model `gemini-3.5-flash-lite`.
- Pengujian langsung ke Gemini API memerlukan API key yang valid di `config.php`.
