// ============================================
// KONFIGURASI KONEKSI DATABASE MySQL
// File: db-config.js
// ============================================

// Untuk Backend Node.js/Express
// Install terlebih dahulu: npm install mysql2

const mysql = require('mysql2/promise');

// Konfigurasi koneksi database
const dbConfig = {
    host: 'localhost',      // Alamat server MySQL
    port: 3306,             // Port MySQL (default 3306)
    user: 'root',           // Username MySQL
    password: '',           // Password MySQL (kosong jika tidak ada)
    database: 'saung_parahyangan',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

// Membuat connection pool
const pool = mysql.createPool(dbConfig);

// Export untuk digunakan di file lain
module.exports = { pool, dbConfig };

// ============================================
// CONTOH QUERY QUERIES YANG SERING DIGUNAKAN
// ============================================

/*

// 1. Ambil semua menu dengan kategori
async function getAllMenu() {
    try {
        const connection = await pool.getConnection();
        const [rows] = await connection.query(`
            SELECT m.id_menu, m.nama_menu, m.harga, k.nama_kategori, m.stok
            FROM menu m
            JOIN kategori k ON m.id_kategori = k.id_kategori
        `);
        connection.release();
        return rows;
    } catch (error) {
        console.error('Error:', error);
    }
}

// 2. Tambah pelanggan baru
async function addPelanggan(nama, noTelpon) {
    try {
        const connection = await pool.getConnection();
        const [result] = await connection.execute(
            'INSERT INTO data_pelanggan (nama_pelanggan, no_telpon) VALUES (?, ?)',
            [nama, noTelpon]
        );
        connection.release();
        return result.insertId;
    } catch (error) {
        console.error('Error:', error);
    }
}

// 3. Buat pesanan baru
async function createPesanan(idPelanggan, totalHarga) {
    try {
        const connection = await pool.getConnection();
        const [result] = await connection.execute(
            'INSERT INTO pesanan (id_pelanggan, total_harga) VALUES (?, ?)',
            [idPelanggan, totalHarga]
        );
        connection.release();
        return result.insertId;
    } catch (error) {
        console.error('Error:', error);
    }
}

// 4. Tambah detail pesanan
async function addDetailPesanan(idPesanan, idMenu, jumlah, harga) {
    try {
        const connection = await pool.getConnection();
        await connection.execute(
            'INSERT INTO detail_pesanan (id_pesanan, id_menu, jumlah, harga) VALUES (?, ?, ?, ?)',
            [idPesanan, idMenu, jumlah, harga]
        );
        connection.release();
    } catch (error) {
        console.error('Error:', error);
    }
}

// 5. Ambil pesanan berdasarkan ID pelanggan
async function getPesananByPelanggan(idPelanggan) {
    try {
        const connection = await pool.getConnection();
        const [rows] = await connection.query(`
            SELECT p.id_pesanan, p.tanggal, p.total_harga
            FROM pesanan p
            WHERE p.id_pelanggan = ?
        `, [idPelanggan]);
        connection.release();
        return rows;
    } catch (error) {
        console.error('Error:', error);
    }
}

// 6. Ambil detail pesanan
async function getDetailPesanan(idPesanan) {
    try {
        const connection = await pool.getConnection();
        const [rows] = await connection.query(`
            SELECT dp.id_detail, m.nama_menu, dp.jumlah, dp.harga
            FROM detail_pesanan dp
            JOIN menu m ON dp.id_menu = m.id_menu
            WHERE dp.id_pesanan = ?
        `, [idPesanan]);
        connection.release();
        return rows;
    } catch (error) {
        console.error('Error:', error);
    }
}

*/

// ============================================
// UNTUK MENGHUBUNGKAN DENGAN EXPRESS
// ============================================

/*

const express = require('express');
const app = express();
const { pool } = require('./db-config');

// Middleware
app.use(express.json());

// API: Ambil semua menu
app.get('/api/menu', async (req, res) => {
    try {
        const connection = await pool.getConnection();
        const [rows] = await connection.query(`
            SELECT m.id_menu, m.nama_menu, m.harga, k.nama_kategori, m.stok
            FROM menu m
            JOIN kategori k ON m.id_kategori = k.id_kategori
        `);
        connection.release();
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// API: Tambah pesanan
app.post('/api/pesanan', async (req, res) => {
    const { idPelanggan, totalHarga, items } = req.body;
    try {
        const connection = await pool.getConnection();
        
        // Insert pesanan
        const [result] = await connection.execute(
            'INSERT INTO pesanan (id_pelanggan, total_harga) VALUES (?, ?)',
            [idPelanggan, totalHarga]
        );
        const idPesanan = result.insertId;

        // Insert detail pesanan
        for (const item of items) {
            await connection.execute(
                'INSERT INTO detail_pesanan (id_pesanan, id_menu, jumlah, harga) VALUES (?, ?, ?, ?)',
                [idPesanan, item.id, item.qty, item.price]
            );
        }

        connection.release();
        res.json({ success: true, idPesanan });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.listen(3000, () => {
    console.log('Server berjalan di port 3000');
});

*/
