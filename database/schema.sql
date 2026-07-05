-- Database untuk Sistem Pemesanan Saung Parahyangan
-- Sesuai dengan ERD yang telah dirancang

-- Membuat Database
CREATE DATABASE IF NOT EXISTS saung_parahyangan;
USE saung_parahyangan;

-- ============================================
-- 1. TABEL KATEGORI (Kategori Menu)
-- ============================================
CREATE TABLE kategori (
    id_kategori INT PRIMARY KEY AUTO_INCREMENT,
    nama_kategori VARCHAR(50) NOT NULL
) ENGINE=InnoDB;

-- ============================================
-- 2. TABEL MENU
-- ============================================
CREATE TABLE menu (
    id_menu INT PRIMARY KEY AUTO_INCREMENT,
    nama_menu VARCHAR(100) NOT NULL,
    harga INT NOT NULL,
    stok INT NOT NULL DEFAULT 100,
    id_kategori INT NOT NULL,
    FOREIGN KEY (id_kategori) REFERENCES kategori(id_kategori) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================
-- 3. TABEL DATA PELANGGAN
-- ============================================
CREATE TABLE data_pelanggan (
    id_pelanggan INT PRIMARY KEY AUTO_INCREMENT,
    nama_pelanggan VARCHAR(100) NOT NULL,
    no_telpon VARCHAR(15) NOT NULL
) ENGINE=InnoDB;

-- ============================================
-- 4. TABEL PESANAN (Order)
-- ============================================
CREATE TABLE pesanan (
    id_pesanan INT PRIMARY KEY AUTO_INCREMENT,
    id_pelanggan INT NOT NULL,
    tanggal DATETIME DEFAULT CURRENT_TIMESTAMP,
    total_harga INT NOT NULL,
    FOREIGN KEY (id_pelanggan) REFERENCES data_pelanggan(id_pelanggan) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================
-- 5. TABEL DETAIL PESANAN (Order Details)
-- ============================================
CREATE TABLE detail_pesanan (
    id_detail INT PRIMARY KEY AUTO_INCREMENT,
    id_pesanan INT NOT NULL,
    id_menu INT NOT NULL,
    jumlah INT NOT NULL,
    harga INT NOT NULL,
    FOREIGN KEY (id_pesanan) REFERENCES pesanan(id_pesanan) ON DELETE CASCADE,
    FOREIGN KEY (id_menu) REFERENCES menu(id_menu) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================
-- DATA DUMMY / SAMPEL
-- ============================================

-- Insert Kategori
INSERT INTO kategori (nama_kategori) VALUES 
('Makanan'),
('Minuman');

-- Insert Menu Makanan
INSERT INTO menu (nama_menu, harga, stok, id_kategori) VALUES 
('Nasi Liwet Teuan', 28000, 100, 1),
('Gado-Gado Masak Saung', 25000, 100, 1),
('Soto Ayam Kuning', 22000, 100, 1),
('Perkedel Kentang Goreng', 15000, 100, 1),
('Lumpia Sunda', 18000, 100, 1),
('Tahu Goreng Kriuk', 12000, 100, 1),
('Sambal Terasi Saung', 8000, 100, 1),
('Wedang Rempah Hangat', 12000, 100, 1),
('Es Jeruk Segar', 10000, 100, 1),
('Teh Tarik Premium', 14000, 100, 1),
('Kopi Saung Spesial', 16000, 100, 1),
('Jus Buah Segar', 18000, 100, 2),
('Es Campur Tradisional', 20000, 100, 2),
('Minuman Jahe Hangat', 11000, 100, 2),
('Es Degan Kelapa Muda', 25000, 100, 2);

-- Insert Data Pelanggan (Sample)
INSERT INTO data_pelanggan (nama_pelanggan, no_telpon) VALUES 
('Budi Santoso', '08123456789'),
('Siti Nurhaliza', '08987654321'),
('Ahmad Ridho', '08567890123');

-- Insert Pesanan (Sample)
INSERT INTO pesanan (id_pelanggan, tanggal, total_harga) VALUES 
(1, NOW(), 56000),
(2, NOW(), 40000),
(3, NOW(), 88000);

-- Insert Detail Pesanan (Sample)
INSERT INTO detail_pesanan (id_pesanan, id_menu, jumlah, harga) VALUES 
(1, 1, 2, 28000),  -- 2x Nasi Liwet
(2, 3, 1, 22000),  -- 1x Soto Ayam
(2, 6, 1, 12000),  -- 1x Tahu Goreng
(3, 1, 2, 28000),  -- 2x Nasi Liwet
(3, 12, 1, 18000), -- 1x Jus Buah
(3, 2, 1, 25000);  -- 1x Gado-Gado

-- ============================================
-- INDEX untuk Performa Query
-- ============================================
CREATE INDEX idx_pelanggan_nama ON data_pelanggan(nama_pelanggan);
CREATE INDEX idx_menu_kategori ON menu(id_kategori);
CREATE INDEX idx_pesanan_pelanggan ON pesanan(id_pelanggan);
CREATE INDEX idx_pesanan_tanggal ON pesanan(tanggal);
CREATE INDEX idx_detail_pesanan ON detail_pesanan(id_pesanan);
CREATE INDEX idx_detail_menu ON detail_pesanan(id_menu);
