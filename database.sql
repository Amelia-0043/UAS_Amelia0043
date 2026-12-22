-- =====================================================================
-- H&M Smart Shopping Assistant - Database Dummy
-- Proyek mahasiswa, bukan situs resmi H&M.
-- Data produk dan stok adalah data dummy.
--
-- Cara impor:
--   1. Jalankan MySQL (XAMPP/Laragon).
--   2. Buka phpMyAdmin, pilih tab Import, pilih file database.sql, klik Go.
--      Atau lewat terminal: mysql -u root < database.sql
--   3. Pastikan config.php memakai database 'hm_smart_shopping'.
--
-- Akun admin dummy: admin@hmsmart.test / admin123
-- =====================================================================

SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS hm_smart_shopping CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE hm_smart_shopping;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS outfit_recommendations;
DROP TABLE IF EXISTS inventory;
DROP TABLE IF EXISTS product_variants;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS stores;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- 1. users
-- ---------------------------------------------------------------------
CREATE TABLE users (
    id_user INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nama VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin') NOT NULL DEFAULT 'admin',
    PRIMARY KEY (id_user),
    UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2. products
-- ---------------------------------------------------------------------
CREATE TABLE products (
    id_product INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nama_produk VARCHAR(120) NOT NULL,
    kategori ENUM('Atasan', 'Bawahan', 'Outer', 'Sepatu', 'Tas') NOT NULL,
    deskripsi TEXT NOT NULL,
    harga INT UNSIGNED NOT NULL,
    gambar VARCHAR(255) NOT NULL,
    PRIMARY KEY (id_product),
    KEY idx_products_kategori (kategori),
    KEY idx_products_nama (nama_produk)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 3. stores
-- ---------------------------------------------------------------------
CREATE TABLE stores (
    id_store INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nama_toko VARCHAR(100) NOT NULL,
    lokasi VARCHAR(150) NOT NULL,
    PRIMARY KEY (id_store)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 4. product_variants
-- ---------------------------------------------------------------------
CREATE TABLE product_variants (
    id_variant INT UNSIGNED NOT NULL AUTO_INCREMENT,
    id_product INT UNSIGNED NOT NULL,
    warna VARCHAR(50) NOT NULL,
    ukuran VARCHAR(20) NOT NULL,
    PRIMARY KEY (id_variant),
    UNIQUE KEY uq_varian_produk (id_product, warna, ukuran),
    KEY idx_varian_warna (warna),
    KEY idx_varian_ukuran (ukuran),
    CONSTRAINT fk_varian_produk FOREIGN KEY (id_product) REFERENCES products (id_product) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 5. inventory
-- ---------------------------------------------------------------------
CREATE TABLE inventory (
    id_inventory INT UNSIGNED NOT NULL AUTO_INCREMENT,
    id_variant INT UNSIGNED NOT NULL,
    id_store INT UNSIGNED NOT NULL,
    jumlah_stok INT UNSIGNED NOT NULL DEFAULT 0,
    PRIMARY KEY (id_inventory),
    UNIQUE KEY uq_inventory_varian_toko (id_variant, id_store),
    KEY idx_inventory_toko (id_store),
    CONSTRAINT fk_inventory_varian FOREIGN KEY (id_variant) REFERENCES product_variants (id_variant) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_inventory_toko FOREIGN KEY (id_store) REFERENCES stores (id_store) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 6. outfit_recommendations
-- ---------------------------------------------------------------------
CREATE TABLE outfit_recommendations (
    id_recommendation INT UNSIGNED NOT NULL AUTO_INCREMENT,
    id_user INT UNSIGNED NULL DEFAULT NULL,
    id_product INT UNSIGNED NOT NULL,
    preferensi_gaya ENUM('Casual', 'Formal', 'Streetwear') NOT NULL,
    tujuan_penggunaan ENUM('Kuliah', 'Bekerja', 'Hangout') NOT NULL,
    hasil_rekomendasi JSON NOT NULL,
    tanggal DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id_recommendation),
    KEY idx_rekomendasi_produk (id_product),
    KEY idx_rekomendasi_user (id_user),
    KEY idx_rekomendasi_tanggal (tanggal),
    CONSTRAINT fk_rekomendasi_user FOREIGN KEY (id_user) REFERENCES users (id_user) ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT fk_rekomendasi_produk FOREIGN KEY (id_product) REFERENCES products (id_product) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- DATA DUMMY: users (1 admin, password: admin123)
-- ---------------------------------------------------------------------
INSERT INTO users (id_user, nama, email, password, role) VALUES
(1, 'Admin H&M Assistant', 'admin@hmsmart.test', '$2y$10$Ng7xvWjnIyZoUXdR6q8Gie5QOuMMemb8NKVDeuzCNlaUWQs3VaM4W', 'admin');

-- ---------------------------------------------------------------------
-- DATA DUMMY: stores (3 toko)
-- ---------------------------------------------------------------------
INSERT INTO stores (id_store, nama_toko, lokasi) VALUES
(1, 'Toko Senayan', 'Jakarta Pusat'),
(2, 'Toko Braga', 'Bandung'),
(3, 'Toko Malioboro', 'Yogyakarta');

-- ---------------------------------------------------------------------
-- DATA DUMMY: products (9 produk yang sudah memakai foto demo dari id.hm.com)
-- ---------------------------------------------------------------------
INSERT INTO products (id_product, nama_produk, kategori, deskripsi, harga, gambar) VALUES
(1, 'Kemeja Oxford Lengan Panjang', 'Atasan', 'Kemeja oxford lengan panjang berbahan katun tebal dengan kerah button-down. Rapi untuk kuliah, kerja, maupun acara formal.', 189000, 'assets/img/products/kemeja-oxford.jpg'),
(2, 'Kaos Katun Essential', 'Atasan', 'Kaos lengan pendek berbahan katun combed yang adem dan nyaman untuk pemakaian sehari-hari.', 99000, 'assets/img/products/kaos-katun.jpg'),
(3, 'Blouse Kerah Polos', 'Atasan', 'Blouse lengan panjang dengan kerah klasik dan potongan longgar. Cocok dipadukan dengan rok atau celana bahan.', 159000, 'assets/img/products/blouse-kerah.jpg'),
(4, 'Sweater Rajut Crewneck', 'Atasan', 'Sweater rajut crewneck bertekstur lembut, cocok untuk cuaca sejuk atau tampilan kasual yang rapi.', 229000, 'assets/img/products/sweater-rajut.jpg'),
(6, 'Celana Chino Slim', 'Bawahan', 'Celana chino potongan slim dengan bahan twill stretch. Pas untuk gaya kasual maupun semi-formal.', 219000, 'assets/img/products/chino-slim.jpg'),
(7, 'Celana Bahan Pleated', 'Bawahan', 'Celana bahan dengan lipatan pleated di bagian depan, nyaman untuk aktivitas kerja dan acara formal.', 249000, 'assets/img/products/celana-bahan.jpg'),
(11, 'Blazer Single Button', 'Outer', 'Blazer satu kancing dengan potongan rapi dan lapisan dalam yang nyaman untuk bekerja atau acara formal.', 399000, 'assets/img/products/blazer.jpg'),
(21, 'Tote Bag Kanvas', 'Tas', 'Tote bag kanvas berukuran sedang dengan tali panjang, muat buku, laptop kecil, dan barang harian.', 139000, 'assets/img/products/tote-bag.jpg'),
(23, 'Backpack Urban', 'Tas', 'Ransel dengan kompartemen laptop dan tali bahu berbusa, cocok untuk kuliah dan mobilitas harian.', 299000, 'assets/img/products/backpack.jpg');

-- ---------------------------------------------------------------------
-- DATA DUMMY: product_variants (kombinasi warna dan ukuran tiap produk)
-- ---------------------------------------------------------------------
INSERT INTO product_variants (id_variant, id_product, warna, ukuran) VALUES
(1, 1, 'Putih', 'S'),
(2, 1, 'Putih', 'M'),
(3, 1, 'Putih', 'L'),
(4, 1, 'Putih', 'XL'),
(5, 1, 'Biru Muda', 'S'),
(6, 1, 'Biru Muda', 'M'),
(7, 1, 'Biru Muda', 'L'),
(8, 1, 'Biru Muda', 'XL'),
(9, 1, 'Krem', 'S'),
(10, 1, 'Krem', 'M'),
(11, 1, 'Krem', 'L'),
(12, 1, 'Krem', 'XL'),
(13, 2, 'Putih', 'S'),
(14, 2, 'Putih', 'M'),
(15, 2, 'Putih', 'L'),
(16, 2, 'Putih', 'XL'),
(17, 2, 'Hitam', 'S'),
(18, 2, 'Hitam', 'M'),
(19, 2, 'Hitam', 'L'),
(20, 2, 'Hitam', 'XL'),
(21, 2, 'Navy', 'S'),
(22, 2, 'Navy', 'M'),
(23, 2, 'Navy', 'L'),
(24, 2, 'Navy', 'XL'),
(25, 2, 'Hijau Sage', 'S'),
(26, 2, 'Hijau Sage', 'M'),
(27, 2, 'Hijau Sage', 'L'),
(28, 2, 'Hijau Sage', 'XL'),
(29, 3, 'Putih', 'S'),
(30, 3, 'Putih', 'M'),
(31, 3, 'Putih', 'L'),
(32, 3, 'Krem', 'S'),
(33, 3, 'Krem', 'M'),
(34, 3, 'Krem', 'L'),
(35, 3, 'Merah Bata', 'S'),
(36, 3, 'Merah Bata', 'M'),
(37, 3, 'Merah Bata', 'L'),
(38, 4, 'Krem', 'M'),
(39, 4, 'Krem', 'L'),
(40, 4, 'Krem', 'XL'),
(41, 4, 'Navy', 'M'),
(42, 4, 'Navy', 'L'),
(43, 4, 'Navy', 'XL'),
(44, 4, 'Abu-abu', 'M'),
(45, 4, 'Abu-abu', 'L'),
(46, 4, 'Abu-abu', 'XL'),
(59, 6, 'Krem', '30'),
(60, 6, 'Krem', '32'),
(61, 6, 'Krem', '34'),
(62, 6, 'Krem', '36'),
(63, 6, 'Navy', '30'),
(64, 6, 'Navy', '32'),
(65, 6, 'Navy', '34'),
(66, 6, 'Navy', '36'),
(67, 6, 'Hitam', '30'),
(68, 6, 'Hitam', '32'),
(69, 6, 'Hitam', '34'),
(70, 6, 'Hitam', '36'),
(71, 6, 'Cokelat', '30'),
(72, 6, 'Cokelat', '32'),
(73, 6, 'Cokelat', '34'),
(74, 6, 'Cokelat', '36'),
(75, 7, 'Hitam', '30'),
(76, 7, 'Hitam', '32'),
(77, 7, 'Hitam', '34'),
(78, 7, 'Hitam', '36'),
(79, 7, 'Abu-abu', '30'),
(80, 7, 'Abu-abu', '32'),
(81, 7, 'Abu-abu', '34'),
(82, 7, 'Abu-abu', '36'),
(83, 7, 'Navy', '30'),
(84, 7, 'Navy', '32'),
(85, 7, 'Navy', '34'),
(86, 7, 'Navy', '36'),
(116, 11, 'Hitam', 'S'),
(117, 11, 'Hitam', 'M'),
(118, 11, 'Hitam', 'L'),
(119, 11, 'Hitam', 'XL'),
(120, 11, 'Navy', 'S'),
(121, 11, 'Navy', 'M'),
(122, 11, 'Navy', 'L'),
(123, 11, 'Navy', 'XL'),
(124, 11, 'Abu-abu', 'S'),
(125, 11, 'Abu-abu', 'M'),
(126, 11, 'Abu-abu', 'L'),
(127, 11, 'Abu-abu', 'XL'),
(215, 21, 'Krem', 'All Size'),
(216, 21, 'Hitam', 'All Size'),
(217, 21, 'Navy', 'All Size'),
(220, 23, 'Hitam', 'All Size'),
(221, 23, 'Navy', 'All Size'),
(222, 23, 'Abu-abu', 'All Size');

-- ---------------------------------------------------------------------
-- DATA DUMMY: inventory (stok tiap varian di 3 toko)
-- Variasi: 0 = Habis, 1-5 = Stok Terbatas, >5 = Tersedia.
-- ---------------------------------------------------------------------
INSERT INTO inventory (id_inventory, id_variant, id_store, jumlah_stok) VALUES
(1, 1, 1, 14),
(2, 1, 2, 9),
(3, 1, 3, 7),
(4, 2, 1, 8),
(5, 2, 2, 4),
(6, 2, 3, 6),
(7, 3, 1, 0),
(8, 3, 2, 0),
(9, 3, 3, 0),
(10, 4, 1, 6),
(11, 4, 2, 1),
(12, 4, 3, 0),
(13, 5, 1, 5),
(14, 5, 2, 7),
(15, 5, 3, 0),
(16, 6, 1, 2),
(17, 6, 2, 9),
(18, 6, 3, 4),
(19, 7, 1, 0),
(20, 7, 2, 3),
(21, 7, 3, 6),
(22, 8, 1, 0),
(23, 8, 2, 0),
(24, 8, 3, 1),
(25, 9, 1, 0),
(26, 9, 2, 0),
(27, 9, 3, 0),
(28, 10, 1, 6),
(29, 10, 2, 5),
(30, 10, 3, 3),
(31, 11, 1, 4),
(32, 11, 2, 0),
(33, 11, 3, 7),
(34, 12, 1, 2),
(35, 12, 2, 1),
(36, 12, 3, 0),
(37, 13, 1, 3),
(38, 13, 2, 0),
(39, 13, 3, 8),
(40, 14, 1, 0),
(41, 14, 2, 8),
(42, 14, 3, 2),
(43, 15, 1, 5),
(44, 15, 2, 12),
(45, 15, 3, 10),
(46, 16, 1, 3),
(47, 16, 2, 15),
(48, 16, 3, 14),
(49, 17, 1, 15),
(50, 17, 2, 14),
(51, 17, 3, 6),
(52, 18, 1, 1),
(53, 18, 2, 11),
(54, 18, 3, 4),
(55, 19, 1, 0),
(56, 19, 2, 0),
(57, 19, 3, 7),
(58, 20, 1, 0),
(59, 20, 2, 9),
(60, 20, 3, 2),
(61, 21, 1, 9),
(62, 21, 2, 2),
(63, 21, 3, 0),
(64, 22, 1, 0),
(65, 22, 2, 8),
(66, 22, 3, 5),
(67, 23, 1, 8),
(68, 23, 2, 2),
(69, 23, 3, 3),
(70, 24, 1, 12),
(71, 24, 2, 10),
(72, 24, 3, 6),
(73, 25, 1, 10),
(74, 25, 2, 6),
(75, 25, 3, 1),
(76, 26, 1, 14),
(77, 26, 2, 6),
(78, 26, 3, 0),
(79, 27, 1, 11),
(80, 27, 2, 4),
(81, 27, 3, 0),
(82, 28, 1, 0),
(83, 28, 2, 7),
(84, 28, 3, 3),
(85, 29, 1, 4),
(86, 29, 2, 0),
(87, 29, 3, 9),
(88, 30, 1, 7),
(89, 30, 2, 3),
(90, 30, 3, 0),
(91, 31, 1, 2),
(92, 31, 2, 0),
(93, 31, 3, 8),
(94, 32, 1, 5),
(95, 32, 2, 12),
(96, 32, 3, 10),
(97, 33, 1, 3),
(98, 33, 2, 15),
(99, 33, 3, 14),
(100, 34, 1, 6),
(101, 34, 2, 1),
(102, 34, 3, 11),
(103, 35, 1, 0),
(104, 35, 2, 0),
(105, 35, 3, 7),
(106, 36, 1, 0),
(107, 36, 2, 9),
(108, 36, 3, 2),
(109, 37, 1, 3),
(110, 37, 2, 0),
(111, 37, 3, 8),
(112, 38, 1, 14),
(113, 38, 2, 6),
(114, 38, 3, 0),
(115, 39, 1, 11),
(116, 39, 2, 4),
(117, 39, 3, 0),
(118, 40, 1, 0),
(119, 40, 2, 7),
(120, 40, 3, 3),
(121, 41, 1, 2),
(122, 41, 2, 0),
(123, 41, 3, 8),
(124, 42, 1, 8),
(125, 42, 2, 5),
(126, 42, 3, 12),
(127, 43, 1, 2),
(128, 43, 2, 3),
(129, 43, 3, 15),
(130, 44, 1, 6),
(131, 44, 2, 1),
(132, 44, 3, 11),
(133, 45, 1, 6),
(134, 45, 2, 0),
(135, 45, 3, 0),
(136, 46, 1, 4),
(137, 46, 2, 0),
(138, 46, 3, 9),
(175, 59, 1, 0),
(176, 59, 2, 8),
(177, 59, 3, 2),
(178, 60, 1, 5),
(179, 60, 2, 12),
(180, 60, 3, 10),
(181, 61, 1, 3),
(182, 61, 2, 15),
(183, 61, 3, 14),
(184, 62, 1, 6),
(185, 62, 2, 1),
(186, 62, 3, 11),
(187, 63, 1, 1),
(188, 63, 2, 11),
(189, 63, 3, 4),
(190, 64, 1, 0),
(191, 64, 2, 0),
(192, 64, 3, 7),
(193, 65, 1, 0),
(194, 65, 2, 9),
(195, 65, 3, 2),
(196, 66, 1, 3),
(197, 66, 2, 0),
(198, 66, 3, 8),
(199, 67, 1, 0),
(200, 67, 2, 8),
(201, 67, 3, 5),
(202, 68, 1, 8),
(203, 68, 2, 2),
(204, 68, 3, 3),
(205, 69, 1, 12),
(206, 69, 2, 10),
(207, 69, 3, 6),
(208, 70, 1, 15),
(209, 70, 2, 14),
(210, 70, 3, 6),
(211, 71, 1, 14),
(212, 71, 2, 6),
(213, 71, 3, 0),
(214, 72, 1, 11),
(215, 72, 2, 4),
(216, 72, 3, 0),
(217, 73, 1, 0),
(218, 73, 2, 7),
(219, 73, 3, 3),
(220, 74, 1, 9),
(221, 74, 2, 2),
(222, 74, 3, 0),
(223, 75, 1, 7),
(224, 75, 2, 3),
(225, 75, 3, 0),
(226, 76, 1, 2),
(227, 76, 2, 0),
(228, 76, 3, 8),
(229, 77, 1, 8),
(230, 77, 2, 5),
(231, 77, 3, 12),
(232, 78, 1, 2),
(233, 78, 2, 3),
(234, 78, 3, 15),
(235, 79, 1, 3),
(236, 79, 2, 15),
(237, 79, 3, 14),
(238, 80, 1, 6),
(239, 80, 2, 1),
(240, 80, 3, 11),
(241, 81, 1, 6),
(242, 81, 2, 0),
(243, 81, 3, 0),
(244, 82, 1, 4),
(245, 82, 2, 0),
(246, 82, 3, 9),
(247, 83, 1, 0),
(248, 83, 2, 9),
(249, 83, 3, 2),
(250, 84, 1, 3),
(251, 84, 2, 0),
(252, 84, 3, 8),
(253, 85, 1, 0),
(254, 85, 2, 8),
(255, 85, 3, 2),
(256, 86, 1, 5),
(257, 86, 2, 12),
(258, 86, 3, 10),
(346, 116, 1, 7),
(347, 116, 2, 3),
(348, 116, 3, 0),
(349, 117, 1, 10),
(350, 117, 2, 4),
(351, 117, 3, 6),
(352, 118, 1, 0),
(353, 118, 2, 0),
(354, 118, 3, 2),
(355, 119, 1, 6),
(356, 119, 2, 1),
(357, 119, 3, 0),
(358, 120, 1, 0),
(359, 120, 2, 0),
(360, 120, 3, 0),
(361, 121, 1, 5),
(362, 121, 2, 8),
(363, 121, 3, 3),
(364, 122, 1, 0),
(365, 122, 2, 4),
(366, 122, 3, 1),
(367, 123, 1, 2),
(368, 123, 2, 0),
(369, 123, 3, 6),
(370, 124, 1, 9),
(371, 124, 2, 2),
(372, 124, 3, 0),
(373, 125, 1, 4),
(374, 125, 2, 0),
(375, 125, 3, 0),
(376, 126, 1, 7),
(377, 126, 2, 5),
(378, 126, 3, 3),
(379, 127, 1, 0),
(380, 127, 2, 0),
(381, 127, 3, 0),
(643, 215, 1, 0),
(644, 215, 2, 9),
(645, 215, 3, 2),
(646, 216, 1, 12),
(647, 216, 2, 10),
(648, 216, 3, 6),
(649, 217, 1, 0),
(650, 217, 2, 7),
(651, 217, 3, 3),
(658, 220, 1, 8),
(659, 220, 2, 2),
(660, 220, 3, 0),
(661, 221, 1, 5),
(662, 221, 2, 0),
(663, 221, 3, 7),
(664, 222, 1, 1),
(665, 222, 2, 0),
(666, 222, 3, 3);

-- Selesai. Jumlah data dummy:
--   produk: 9, varian: 92, baris stok: 276
--   status stok: Habis=75, Stok Terbatas=87, Tersedia=114
