// ============================================
// SERVER BACKEND - REAL TIME dengan Socket.io
// File: server.js
// Jalankan: node server.js atau npm start
// ============================================

const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const mysql = require('mysql2/promise');
const cors = require('cors');
const path = require('path');
const { pool } = require('../config/db-config');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// ============================================
// API ROUTES - GET MENU DARI DATABASE
// ============================================

// API: Ambil semua menu dengan kategori
app.get('/api/menu', async (req, res) => {
    try {
        const connection = await pool.getConnection();
        const [rows] = await connection.query(`
            SELECT m.id_menu, m.nama_menu, m.harga, k.nama_kategori, m.stok
            FROM menu m
            JOIN kategori k ON m.id_kategori = k.id_kategori
            ORDER BY m.id_kategori, m.id_menu
        `);
        connection.release();
        res.json(rows);
    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({ error: error.message });
    }
});

// API: Ambil kategori
app.get('/api/kategori', async (req, res) => {
    try {
        const connection = await pool.getConnection();
        const [rows] = await connection.query('SELECT * FROM kategori');
        connection.release();
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// API: Ambil menu berdasarkan kategori
app.get('/api/menu/kategori/:idKategori', async (req, res) => {
    try {
        const { idKategori } = req.params;
        const connection = await pool.getConnection();
        const [rows] = await connection.query(
            'SELECT * FROM menu WHERE id_kategori = ?',
            [idKategori]
        );
        connection.release();
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ============================================
// API ROUTES - PESANAN (ORDER)
// ============================================

// API: Tambah pelanggan dan pesanan
app.post('/api/pesanan', async (req, res) => {
    const { nama_pelanggan, no_telpon, total_harga, items } = req.body;
    
    try {
        console.log('📥 Menerima pesanan:', { nama_pelanggan, no_telpon, total_harga, items_count: items?.length });
        
        // Validasi input
        if (!nama_pelanggan || !no_telpon || !total_harga || !items || items.length === 0) {
            return res.status(400).json({ 
                error: 'Data tidak lengkap. Diperlukan: nama_pelanggan, no_telpon, total_harga, items' 
            });
        }

        const connection = await pool.getConnection();
        
        // Insert pelanggan
        const [pelangganResult] = await connection.execute(
            'INSERT INTO data_pelanggan (nama_pelanggan, no_telpon) VALUES (?, ?)',
            [nama_pelanggan, no_telpon]
        );
        const idPelanggan = pelangganResult.insertId;
        console.log('✓ Pelanggan inserted:', idPelanggan);

        // Insert pesanan
        const [pesananResult] = await connection.execute(
            'INSERT INTO pesanan (id_pelanggan, total_harga) VALUES (?, ?)',
            [idPelanggan, total_harga]
        );
        const idPesanan = pesananResult.insertId;
        console.log('✓ Pesanan inserted:', idPesanan);

        // Insert detail pesanan
        for (const item of items) {
            console.log(`  ├─ Insert item: id_menu=${item.id}, qty=${item.qty}, price=${item.price}`);
            
            await connection.execute(
                'INSERT INTO detail_pesanan (id_pesanan, id_menu, jumlah, harga) VALUES (?, ?, ?, ?)',
                [idPesanan, item.id, item.qty, item.price]
            );

            // Update stok menu
            await connection.execute(
                'UPDATE menu SET stok = stok - ? WHERE id_menu = ?',
                [item.qty, item.id]
            );
            console.log(`  └─ Stok updated: -${item.qty}`);
        }

        connection.release();
        
        console.log('✅ Pesanan berhasil disimpan! ID:', idPesanan);
        
        // Broadcast ke semua client bahwa ada pesanan baru
        io.emit('pesanan-baru', {
            idPesanan,
            nama_pelanggan,
            total_harga,
            items_count: items.length,
            waktu: new Date().toLocaleString('id-ID')
        });

        res.json({ 
            success: true, 
            idPesanan,
            idPelanggan,
            message: 'Pesanan berhasil disimpan ke database!'
        });
    } catch (error) {
        console.error('❌ Error pesanan:', error.message, error.code);
        res.status(500).json({ error: error.message });
    }
});

// API: Ambil semua pesanan
app.get('/api/pesanan', async (req, res) => {
    try {
        const connection = await pool.getConnection();
        const [rows] = await connection.query(`
            SELECT p.id_pesanan, dp.nama_pelanggan, dp.no_telpon, p.tanggal, p.total_harga
            FROM pesanan p
            JOIN data_pelanggan dp ON p.id_pelanggan = dp.id_pelanggan
            ORDER BY p.tanggal DESC
            LIMIT 50
        `);
        connection.release();
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// API: Ambil detail pesanan
app.get('/api/pesanan/:idPesanan', async (req, res) => {
    try {
        const { idPesanan } = req.params;
        const connection = await pool.getConnection();
        const [rows] = await connection.query(`
            SELECT dp_pesanan.id_detail, m.nama_menu, dp_pesanan.jumlah, dp_pesanan.harga
            FROM detail_pesanan dp_pesanan
            JOIN menu m ON dp_pesanan.id_menu = m.id_menu
            WHERE dp_pesanan.id_pesanan = ?
        `, [idPesanan]);
        connection.release();
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ============================================
// SOCKET.IO - REAL TIME EVENTS
// ============================================

io.on('connection', (socket) => {
    console.log('🔌 Client terhubung:', socket.id);

    // Event: Client request data menu terbaru
    socket.on('request-menu', async () => {
        try {
            const connection = await pool.getConnection();
            const [menus] = await connection.query(`
                SELECT m.id_menu, m.nama_menu, m.harga, k.nama_kategori, m.stok
                FROM menu m
                JOIN kategori k ON m.id_kategori = k.id_kategori
                ORDER BY m.id_kategori, m.id_menu
            `);
            connection.release();
            socket.emit('menu-update', menus);
        } catch (error) {
            console.error('Error:', error);
        }
    });

    // Event: Client request stok terbaru
    socket.on('request-stok', async (idMenu) => {
        try {
            const connection = await pool.getConnection();
            const [result] = await connection.query(
                'SELECT stok FROM menu WHERE id_menu = ?',
                [idMenu]
            );
            connection.release();
            if (result.length > 0) {
                socket.emit('stok-update-' + idMenu, result[0].stok);
            }
        } catch (error) {
            console.error('Error:', error);
        }
    });

    // Event: Broadcast pesanan baru ke semua client
    socket.on('pesanan-checkout', (data) => {
        io.emit('pesanan-baru', data);
    });

    socket.on('disconnect', () => {
        console.log('❌ Client disconnect:', socket.id);
    });
});

// ============================================
// MULAI SERVER
// ============================================
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`🚀 Server berjalan di http://localhost:${PORT}`);
    console.log('📡 Socket.io siap untuk real-time updates');
    console.log('🗄️  Database: saung_parahyangan');
    console.log('⏰ Waktu:', new Date().toLocaleString('id-ID'));
});
