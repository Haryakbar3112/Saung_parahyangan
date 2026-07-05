// ============================================
// SOCKET.IO - KONEKSI REAL-TIME KE SERVER
// ============================================
const socket = io('http://localhost:3000', {
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 5
});

socket.on('connect', () => {
    console.log('✅ Terhubung ke server real-time');
    // Request data menu terbaru dari database
    socket.emit('request-menu');
});

socket.on('disconnect', () => {
    console.log('❌ Terputus dari server');
});

// Dengarkan update menu dari server
socket.on('menu-update', (menus) => {
    console.log('📋 Menu diperbarui dari database:', menus);
    loadMenuFromDatabase(menus);
});

// Dengarkan pesanan baru dari client lain
socket.on('pesanan-baru', (data) => {
    console.log('🔔 Pesanan baru masuk:', data);
    showNotification(`Pesanan baru dari ${data.nama_pelanggan}: Rp ${data.total_harga.toLocaleString('id-ID')}`);
});

// ============================================
// DATABASE STATE - KERANJANG BELANJA TEMPORARY
// ============================================
let cart = [];

// Fungsi Tambah Menu ke Keranjang
function addToCart(id, name, price) {
    // Cek apakah item sudah ada di dalam keranjang
    const existingItem = cart.find(item => item.id === id);

    if (existingItem) {
        existingItem.qty += 1;
    } else {
        cart.push({ id, name, price, qty: 1 });
    }

    updateCartUI();
}

// Fungsi Mengubah Jumlah Kuantitas Item Berbelanja
function changeQty(id, delta) {
    const item = cart.find(item => item.id === id);
    if (!item) return;

    item.qty += delta;

    // Jika qty menjadi 0, hapus item dari keranjang
    if (item.qty <= 0) {
        cart = cart.filter(item => item.id !== id);
    }

    updateCartUI();
}

// Fungsi Sinkronisasi Data ke Tampilan Layar (UI)
function updateCartUI() {
    const container = document.getElementById('cart-items-container');
    const totalElement = document.getElementById('cart-total');
    const navCount = document.getElementById('cart-count-nav');
    const floatingCount = document.getElementById('floating-cart-count');

    // Reset isi kontainer keranjang
    container.innerHTML = '';

    if (cart.length === 0) {
        container.innerHTML = '<p class="empty-msg">Keranjang Anda masih kosong.</p>';
        totalElement.innerText = 'Rp 0';
        navCount.innerText = '0';
        floatingCount.innerText = '0';
        return;
    }

    let totalHarga = 0;
    let totalBarang = 0;

    cart.forEach(item => {
        totalHarga += item.price * item.qty;
        totalBarang += item.qty;

        const itemRow = document.createElement('div');
        itemRow.className = 'cart-item';
        itemRow.innerHTML = `
            <div>
                <strong>${item.name}</strong><br>
                <span>Rp ${(item.price * item.qty).toLocaleString('id-ID')}</span>
            </div>
            <div class="cart-item-qty">
                <button class="btn-qty" onclick="changeQty('${item.id}', -1)">-</button>
                <span>${item.qty}</span>
                <button class="btn-qty" onclick="changeQty('${item.id}', 1)">+</button>
            </div>
        `;
        container.appendChild(itemRow);
    });

    // Perbarui teks total angka & harga keuangan
    totalElement.innerText = `Rp ${totalHarga.toLocaleString('id-ID')}`;
    navCount.innerText = totalBarang;
    floatingCount.innerText = totalBarang;
}

// Fungsi Buka Tutup Panel Keranjang (Berguna khusus di Tampilan HP)
function toggleCart() {
    const sidebar = document.getElementById('cartSidebar');
    sidebar.classList.toggle('active');
}

// Fungsi Selesaikan Proses Pengisian Formulir & Transaksi (Checkout)
function checkoutPesanan() {
    const nameInput = document.getElementById('cust-name').value.trim();
    const tableInput = document.getElementById('cust-table').value.trim();

    if (cart.length === 0) {
        alert("Keranjang belanja Anda masih kosong! Silakan pilih menu terlebih dahulu.");
        return;
    }

    if (nameInput === "" || tableInput === "") {
        alert("Mohon lengkapi Nama Pemesan dan Nomor Meja / Alamat Anda!");
        return;
    }

    // Hitung total harga
    let totalHarga = 0;
    let itemRowsText = '';
    let itemsForDB = [];

    cart.forEach(item => {
        totalHarga += item.price * item.qty;
        itemRowsText += `<p>• ${item.name} x${item.qty} = Rp ${(item.price * item.qty).toLocaleString('id-ID')}</p>`;
        // Extract numeric ID - handle both 'm1', 'f1', 'd1' formats
        let numericId = item.id.toString();
        // Remove non-numeric characters
        numericId = numericId.replace(/[^0-9]/g, '');
        
        itemsForDB.push({
            id: parseInt(numericId) || 1, // Fallback ke 1 jika parsing gagal
            name: item.name,
            qty: item.qty,
            price: item.price
        });
    });

    // Generate Struk Nota Pembelian Digital di Layar
    const receiptContainer = document.getElementById('receipt-content');
    receiptContainer.innerHTML = `
        <div class="receipt">
            <p><strong>SAUNG PARAHYANGAN RESTO</strong></p>
            <p>-----------------------------------</p>
            <p><strong>Pemesan:</strong> ${nameInput}</p>
            <p><strong>Lokasi/Meja:</strong> ${tableInput}</p>
            <p><strong>Waktu:</strong> ${new Date().toLocaleString('id-ID')}</p>
            <p>-----------------------------------</p>
            ${itemRowsText}
            <p>-----------------------------------</p>
            <p><strong>Total Bayar:</strong> Rp ${totalHarga.toLocaleString('id-ID')}</p>
        </div>
    `;

    // Kirim pesanan ke server (database)
    sendPesananToServer(nameInput, tableInput, totalHarga, itemsForDB);

    // Tampilkan Jendela Modal Sukses
    document.getElementById('successModal').style.display = 'flex';
}

// Fungsi: Kirim pesanan ke server untuk disimpan di database
async function sendPesananToServer(nama, alamatMeja, totalHarga, items) {
    try {
        // Validasi items
        if (!items || items.length === 0) {
            alert("Error: Tidak ada item untuk dipesan");
            return;
        }

        // Validasi setiap item punya ID numerik yang valid
        const validItems = items.map(item => ({
            id: parseInt(item.id) || 0,
            name: item.name,
            qty: parseInt(item.qty) || 1,
            price: parseInt(item.price) || 0
        })).filter(item => item.id > 0);

        if (validItems.length === 0) {
            alert("Error: Item tidak valid");
            console.error("Invalid items:", items);
            return;
        }

        console.log('📤 Mengirim pesanan ke server dengan items:', validItems);

        const response = await fetch('http://localhost:3000/api/pesanan', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                nama_pelanggan: nama,
                no_telpon: alamatMeja,
                total_harga: totalHarga,
                items: validItems
            })
        });

        const data = await response.json();
        
        if (data.success) {
            console.log('✅ Pesanan berhasil disimpan ke database! ID:', data.idPesanan);
            
            // Broadcast ke semua client
            socket.emit('pesanan-checkout', {
                idPesanan: data.idPesanan,
                nama_pelanggan: nama,
                total_harga: totalHarga,
                items: items,
                waktu: new Date().toLocaleString('id-ID')
            });

            // Tambahkan pesan sukses di receipt
            const msgDiv = document.createElement('p');
            msgDiv.style.color = '#2e6f40';
            msgDiv.style.fontWeight = 'bold';
            msgDiv.style.marginTop = '10px';
            msgDiv.innerHTML = `✅ ${data.message}<br>ID Pesanan: #${data.idPesanan}`;
            document.getElementById('receipt-content').appendChild(msgDiv);
        } else {
            console.error('❌ Error:', data.error);
            alert('Error mengirim pesanan: ' + data.error);
        }
    } catch (error) {
        console.error('❌ Error menghubungi server:', error);
        alert('Error: Pastikan server sudah berjalan di http://localhost:3000');
        
        // Fallback: tampilkan pesan lokal
        const msgDiv = document.createElement('p');
        msgDiv.style.color = '#ff6b6b';
        msgDiv.style.fontWeight = 'bold';
        msgDiv.style.marginTop = '10px';
        msgDiv.innerHTML = '⚠️ Pesanan disimpan secara lokal (server belum terhubung)';
        document.getElementById('receipt-content').appendChild(msgDiv);
    }
}

// Fungsi Menutup Jendela Modal Transaksi Sukses & Reset Data
function closeModal() {
    document.getElementById('successModal').style.display = 'none';
    // Mengosongkan isian form & isi keranjang kembali semula
    cart = [];
    document.getElementById('cust-name').value = '';
    document.getElementById('cust-table').value = '';
    updateCartUI();
}

// ============================================
// UTILITY FUNCTIONS - REAL TIME
// ============================================

// Fungsi: Load menu dari database via API
async function loadMenuFromDatabase(menus = null) {
    try {
        // Jika belum ada menus dari parameter, fetch dari API
        if (!menus) {
            const response = await fetch('http://localhost:3000/api/menu');
            menus = await response.json();
        }

        // Kelompokkan menu per kategori
        const foodMenus = menus.filter(m => m.nama_kategori.toLowerCase().includes('makanan'));
        const drinkMenus = menus.filter(m => m.nama_kategori.toLowerCase().includes('minuman'));

        // Clear existing
        const foodContainer = document.getElementById('food-container');
        const drinkContainer = document.getElementById('drink-container');
        if (foodContainer) foodContainer.innerHTML = '';
        if (drinkContainer) drinkContainer.innerHTML = '';

        // Render food menus
        if (foodContainer && foodMenus.length > 0) {
            foodMenus.forEach(menu => {
                const card = createMenuCard(menu);
                foodContainer.appendChild(card);
            });
        }

        // Render drink menus
        if (drinkContainer && drinkMenus.length > 0) {
            drinkMenus.forEach(menu => {
                const card = createMenuCard(menu);
                drinkContainer.appendChild(card);
            });
        }

        console.log('✅ Menu dimuat dari database:', menus.length, 'item');
    } catch (error) {
        console.error('❌ Error load menu:', error);
        console.log('⚠️ Menggunakan menu default dari HTML');
    }
}

// Fungsi: Buat card menu secara dinamis
function createMenuCard(menu) {
    const card = document.createElement('div');
    card.className = 'menu-card';
    card.setAttribute('data-id', 'm' + menu.id_menu);
    card.setAttribute('data-name', menu.nama_menu);
    card.setAttribute('data-price', menu.harga);
    
    card.innerHTML = `
        <div class="menu-info">
            <h4>${menu.nama_menu}</h4>
            <p>Stok: ${menu.stok} tersedia</p>
            <div class="card-footer">
                <span class="price">Rp ${menu.harga.toLocaleString('id-ID')}</span>
                <button class="btn-add" onclick="addToCart('m${menu.id_menu}', '${menu.nama_menu}', ${menu.harga})">
                    ${menu.stok > 0 ? '+ Tambah' : 'Habis'}
                </button>
            </div>
        </div>
    `;
    return card;
}

// Fungsi: Tampilkan notifikasi
function showNotification(message) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background-color: #2e6f40;
        color: white;
        padding: 15px 20px;
        border-radius: 5px;
        z-index: 9999;
        box-shadow: 0 2px 10px rgba(0,0,0,0.2);
        animation: slideIn 0.3s ease-out;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// CSS Animation untuk notifikasi
if (!document.querySelector('style[data-notifications]')) {
    const style = document.createElement('style');
    style.setAttribute('data-notifications', 'true');
    style.textContent = `
        @keyframes slideIn {
            from { transform: translateX(400px); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOut {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(400px); opacity: 0; }
        }
    `;
    document.head.appendChild(style);
}

// ============================================
// INIT - LOAD DATA SAAT HALAMAN LOADED
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Aplikasi dimulai...');
    
    // Tunggu socket terhubung baru load menu
    if (typeof socket !== 'undefined') {
        // Jika socket sudah tersedia, emit request menu
        socket.emit('request-menu');
    } else {
        // Fallback: load menu dari API
        loadMenuFromDatabase();
    }
});