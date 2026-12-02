// Worker Dashboard JavaScript

let currentUser = null;
let currentWarehouse = null;
let warehouseInventory = [];

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    // Check authentication
    currentUser = requireAuth(['worker']);
    if (!currentUser) return;
    
    // Set user info
    document.getElementById('userName').textContent = currentUser.name;
    document.getElementById('userWarehouse').textContent = currentUser.warehouse;
    document.getElementById('topWarehouse').textContent = currentUser.warehouse;
    
    // Get user's warehouse
    const warehouses = getWarehouses();
    currentWarehouse = warehouses.find(w => w.name === currentUser.warehouse);
    
    // Setup event listeners
    setupEventListeners();
    
    // Load initial data
    loadWarehouseInventory();
    updateDashboardStats();
    loadRecentActivity();
    
    // Show dashboard by default
    showView('dashboard');
});

// Setup Event Listeners
function setupEventListeners() {
    // Mobile menu toggle
    document.getElementById('menuToggle')?.addEventListener('click', toggleSidebar);
    document.getElementById('sidebarToggle')?.addEventListener('click', toggleSidebar);
    
    // Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const view = item.dataset.view;
            showView(view);
            
            // Update active state
            document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
            
            // Close sidebar on mobile
            if (window.innerWidth <= 1024) {
                toggleSidebar();
            }
        });
    });
    
    // Search
    document.getElementById('globalSearch')?.addEventListener('input', handleSearch);
    
    // Forms
    document.getElementById('stockUpdateForm')?.addEventListener('submit', handleStockUpdate);
    document.getElementById('transferForm')?.addEventListener('submit', handleTransfer);
    document.getElementById('saleForm')?.addEventListener('submit', handleSale);
    
    // Filters
    document.getElementById('categoryFilter')?.addEventListener('change', loadWarehouseInventory);
    document.getElementById('stockFilter')?.addEventListener('change', loadWarehouseInventory);
}

// Toggle Sidebar
function toggleSidebar() {
    document.querySelector('.sidebar')?.classList.toggle('active');
}

// Show View
function showView(viewName) {
    // Hide all views
    document.querySelectorAll('.content-area').forEach(view => {
        view.classList.remove('active-view');
    });
    
    // Show selected view
    const view = document.getElementById(`${viewName}View`);
    if (view) {
        view.classList.add('active-view');
        
        // Load data for specific views
        switch(viewName) {
            case 'products':
                loadWarehouseInventory();
                break;
            case 'stock-tracking':
                loadStockTracking();
                break;
            case 'transfers':
                loadTransfers();
                break;
            case 'sales':
                loadSales();
                break;
            case 'suppliers':
                loadSuppliers();
                break;
        }
    }
}

// Load Warehouse Inventory
function loadWarehouseInventory() {
    if (!currentWarehouse) return;
    
    const inventory = getInventory();
    warehouseInventory = inventory.filter(item => item.warehouseId === currentWarehouse.id);
    
    // Apply filters
    const categoryFilter = document.getElementById('categoryFilter')?.value;
    const stockFilter = document.getElementById('stockFilter')?.value;
    
    let filtered = [...warehouseInventory];
    
    if (categoryFilter) {
        filtered = filtered.filter(item => item.category === categoryFilter);
    }
    
    if (stockFilter) {
        filtered = filtered.filter(item => {
            const status = getStockStatus(item.quantity, item.minStock);
            return status.level === stockFilter;
        });
    }
    
    renderProducts(filtered);
}

// Render Products
function renderProducts(products) {
    const container = document.getElementById('productsContainer');
    if (!container) return;
    
    if (products.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 4rem 1rem;">
                <i class="fas fa-box-open" style="font-size: 4rem; color: var(--text-tertiary); margin-bottom: 1rem;"></i>
                <h3 style="color: var(--text-secondary); font-size: 1.25rem;">No products in your warehouse</h3>
            </div>
        `;
        return;
    }
    
    container.innerHTML = products.map(product => `
        <div class="product-card">
            <div class="product-image-container">
                ${product.image 
                    ? `<img src="${product.image}" alt="${product.name}" class="product-image" onerror="this.parentElement.innerHTML='<div class=\\'product-placeholder\\'>📦</div>'">`
                    : '<div class="product-placeholder">📦</div>'
                }
                <span class="product-badge ${getBadgeClass(product.quantity, product.minStock)}">
                    ${getStockStatusText(product.quantity, product.minStock)}
                </span>
            </div>
            
            <div class="product-content">
                <div class="product-header">
                    <div class="product-category">
                        <i class="fas fa-tag"></i>
                        ${product.category}
                    </div>
                    <h3 class="product-name">${product.name}</h3>
                    <p class="product-sku">SKU: ${product.sku}</p>
                </div>
                
                <div class="product-details">
                    <div class="detail-item">
                        <span class="detail-label">Price</span>
                        <span class="detail-value">${formatNaira(product.price)}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Stock</span>
                        <span class="detail-value">${product.quantity}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Min Stock</span>
                        <span class="detail-value">${product.minStock}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Supplier</span>
                        <span class="detail-value" style="font-size: 0.75rem;">${getSupplierName(product.supplierId)}</span>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

// Update Dashboard Stats
function updateDashboardStats() {
    if (!currentWarehouse) return;
    
    const inventory = getInventory();
    const warehouseItems = inventory.filter(item => item.warehouseId === currentWarehouse.id);
    
    const warehouseStock = warehouseItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalItems = warehouseItems.length;
    const lowStockItems = warehouseItems.filter(item => item.quantity <= item.minStock).length;
    
    // Get today's sales
    const sales = getSales();
    const today = new Date().toDateString();
    const todaySales = sales.filter(sale => 
        new Date(sale.date).toDateString() === today && 
        sale.warehouseId === currentWarehouse.id
    ).length;
    
    document.getElementById('warehouseStock').textContent = warehouseStock.toLocaleString();
    document.getElementById('totalItems').textContent = totalItems;
    document.getElementById('lowStockItems').textContent = lowStockItems;
    document.getElementById('todaySales').textContent = todaySales;
}

// Load Recent Activity
function loadRecentActivity() {
    const logs = getActivityLogs();
    const myLogs = logs.filter(log => log.userId === currentUser.id).slice(0, 10);
    
    const container = document.getElementById('recentActivity');
    if (!container) return;
    
    if (myLogs.length === 0) {
        container.innerHTML = '<p style="color: var(--text-secondary); padding: 1rem;">No recent activity</p>';
        return;
    }
    
    container.innerHTML = myLogs.map(log => `
        <div class="activity-item">
            <div class="activity-icon">
                <i class="fas ${getActivityIcon(log.action)}"></i>
            </div>
            <div class="activity-content">
                <div class="activity-text">${log.description}</div>
                <div class="activity-time">${formatTime(log.timestamp)}</div>
            </div>
        </div>
    `).join('');
}

// Load Stock Tracking
function loadStockTracking() {
    if (!currentWarehouse) return;
    
    const inventory = getInventory();
    const warehouseItems = inventory.filter(item => item.warehouseId === currentWarehouse.id);
    
    // Populate product dropdown
    const productSelect = document.getElementById('stockProduct');
    if (productSelect) {
        productSelect.innerHTML = '<option value="">Choose a product...</option>' +
            warehouseItems.map(item => 
                `<option value="${item.id}">${item.name} (${item.sku}) - Current: ${item.quantity}</option>`
            ).join('');
    }
    
    // Populate stock table
    const tableBody = document.getElementById('stockTableBody');
    if (tableBody) {
        tableBody.innerHTML = warehouseItems.map(item => {
            const status = getStockStatus(item.quantity, item.minStock);
            return `
                <tr>
                    <td>${item.name}</td>
                    <td>${item.sku}</td>
                    <td><strong>${item.quantity}</strong></td>
                    <td>${item.minStock}</td>
                    <td><span class="badge ${status.class}">${status.text}</span></td>
                </tr>
            `;
        }).join('');
    }
}

// Handle Stock Update
function handleStockUpdate(e) {
    e.preventDefault();
    
    const productId = parseInt(document.getElementById('stockProduct').value);
    const action = document.getElementById('stockAction').value;
    const quantity = parseInt(document.getElementById('stockQuantity').value);
    const reason = document.getElementById('stockReason').value;
    
    const inventory = getInventory();
    const productIndex = inventory.findIndex(item => item.id === productId);
    
    if (productIndex === -1) {
        showNotification('Product not found', 'error');
        return;
    }
    
    const product = inventory[productIndex];
    let newQuantity = product.quantity;
    
    switch(action) {
        case 'add':
            newQuantity += quantity;
            break;
        case 'remove':
            newQuantity = Math.max(0, newQuantity - quantity);
            break;
        case 'set':
            newQuantity = quantity;
            break;
    }
    
    inventory[productIndex].quantity = newQuantity;
    saveInventory(inventory);
    
    // Log activity
    logActivity({
        userId: currentUser.id,
        userName: currentUser.name,
        action: 'stock_update',
        description: `Updated stock for ${product.name}: ${action} ${quantity} units. Reason: ${reason}`,
        timestamp: new Date().toISOString()
    });
    
    showNotification('Stock updated successfully', 'success');
    loadStockTracking();
    updateDashboardStats();
    e.target.reset();
}

// Load Transfers
function loadTransfers() {
    if (!currentWarehouse) return;
    
    // Populate product dropdown
    const inventory = getInventory();
    const warehouseItems = inventory.filter(item => item.warehouseId === currentWarehouse.id);
    
    const productSelect = document.getElementById('transferProduct');
    if (productSelect) {
        productSelect.innerHTML = '<option value="">Select product...</option>' +
            warehouseItems.map(item => 
                `<option value="${item.id}">${item.name} - Available: ${item.quantity}</option>`
            ).join('');
    }
    
    // Populate warehouse dropdown (excluding current warehouse)
    const warehouses = getWarehouses();
    const warehouseSelect = document.getElementById('transferTo');
    if (warehouseSelect) {
        warehouseSelect.innerHTML = '<option value="">Select warehouse...</option>' +
            warehouses
                .filter(w => w.id !== currentWarehouse.id)
                .map(w => `<option value="${w.id}">${w.name}</option>`)
                .join('');
    }
    
    // Load transfer history
    const transfers = getTransfers();
    const myTransfers = transfers.filter(t => 
        t.fromWarehouse === currentWarehouse.id || t.toWarehouse === currentWarehouse.id
    );
    
    const container = document.getElementById('transfersList');
    if (!container) return;
    
    if (myTransfers.length === 0) {
        container.innerHTML = '<p style="color: var(--text-secondary); padding: 1rem;">No transfer history</p>';
        return;
    }
    
    container.innerHTML = myTransfers.map(transfer => `
        <div class="transfer-card">
            <div class="transfer-header">
                <span class="transfer-status ${transfer.status}">${transfer.status}</span>
                <span class="transfer-date">${formatDate(transfer.date)}</span>
            </div>
            <div class="transfer-details">
                <p><strong>${transfer.productName}</strong> (${transfer.quantity} units)</p>
                <p>From: <strong>${getWarehouseName(transfer.fromWarehouse)}</strong></p>
                <p>To: <strong>${getWarehouseName(transfer.toWarehouse)}</strong></p>
                <p class="transfer-reason">Reason: ${transfer.reason}</p>
            </div>
        </div>
    `).join('');
}

// Handle Transfer
function handleTransfer(e) {
    e.preventDefault();
    
    const productId = parseInt(document.getElementById('transferProduct').value);
    const toWarehouseId = parseInt(document.getElementById('transferTo').value);
    const quantity = parseInt(document.getElementById('transferQuantity').value);
    const reason = document.getElementById('transferReason').value;
    
    const inventory = getInventory();
    const product = inventory.find(item => item.id === productId);
    
    if (!product) {
        showNotification('Product not found', 'error');
        return;
    }
    
    if (product.quantity < quantity) {
        showNotification('Insufficient stock for transfer', 'error');
        return;
    }
    
    // Create transfer record
    const transfer = {
        id: Date.now(),
        productId: productId,
        productName: product.name,
        fromWarehouse: currentWarehouse.id,
        toWarehouse: toWarehouseId,
        quantity: quantity,
        reason: reason,
        status: 'pending',
        date: new Date().toISOString(),
        createdBy: currentUser.name
    };
    
    const transfers = getTransfers();
    transfers.push(transfer);
    saveTransfers(transfers);
    
    // Update stock
    product.quantity -= quantity;
    saveInventory(inventory);
    
    // Log activity
    logActivity({
        userId: currentUser.id,
        userName: currentUser.name,
        action: 'transfer',
        description: `Initiated transfer of ${quantity} units of ${product.name} to ${getWarehouseName(toWarehouseId)}`,
        timestamp: new Date().toISOString()
    });
    
    showNotification('Transfer request created successfully', 'success');
    loadTransfers();
    updateDashboardStats();
    e.target.reset();
}

// Load Sales
function loadSales() {
    if (!currentWarehouse) return;
    
    // Populate product dropdown
    const inventory = getInventory();
    const warehouseItems = inventory.filter(item => item.warehouseId === currentWarehouse.id);
    
    const productSelect = document.getElementById('saleProduct');
    if (productSelect) {
        productSelect.innerHTML = '<option value="">Select product...</option>' +
            warehouseItems.map(item => 
                `<option value="${item.id}" data-price="${item.price}">${item.name} - ₦${item.price.toLocaleString()} (Stock: ${item.quantity})</option>`
            ).join('');
    }
    
    // Load sales history
    const sales = getSales();
    const mySales = sales.filter(s => s.warehouseId === currentWarehouse.id).slice(0, 20);
    
    const container = document.getElementById('salesList');
    if (!container) return;
    
    if (mySales.length === 0) {
        container.innerHTML = '<p style="color: var(--text-secondary); padding: 1rem;">No sales recorded yet</p>';
        return;
    }
    
    container.innerHTML = mySales.map(sale => `
        <div class="sale-card">
            <div class="sale-header">
                <span class="sale-invoice">Invoice #${sale.invoiceNumber}</span>
                <span class="sale-date">${formatDate(sale.date)}</span>
            </div>
            <div class="sale-details">
                <p><strong>${sale.productName}</strong></p>
                <p>Quantity: ${sale.quantity} × ${formatNaira(sale.unitPrice)} = <strong>${formatNaira(sale.totalAmount)}</strong></p>
                <p>Customer: ${sale.customerName}</p>
                ${sale.customerPhone ? `<p>Phone: ${sale.customerPhone}</p>` : ''}
                ${sale.notes ? `<p class="sale-notes">${sale.notes}</p>` : ''}
            </div>
        </div>
    `).join('');
}

// Handle Sale
function handleSale(e) {
    e.preventDefault();
    
    const productId = parseInt(document.getElementById('saleProduct').value);
    const quantity = parseInt(document.getElementById('saleQuantity').value);
    const customerName = document.getElementById('customerName').value;
    const customerPhone = document.getElementById('customerPhone').value;
    const notes = document.getElementById('saleNotes').value;
    
    const inventory = getInventory();
    const productIndex = inventory.findIndex(item => item.id === productId);
    
    if (productIndex === -1) {
        showNotification('Product not found', 'error');
        return;
    }
    
    const product = inventory[productIndex];
    
    if (product.quantity < quantity) {
        showNotification('Insufficient stock', 'error');
        return;
    }
    
    // Create sale record
    const sale = {
        id: Date.now(),
        invoiceNumber: 'INV-' + Date.now(),
        productId: productId,
        productName: product.name,
        quantity: quantity,
        unitPrice: product.price,
        totalAmount: product.price * quantity,
        customerName: customerName,
        customerPhone: customerPhone,
        notes: notes,
        warehouseId: currentWarehouse.id,
        soldBy: currentUser.name,
        date: new Date().toISOString()
    };
    
    const sales = getSales();
    sales.push(sale);
    saveSales(sales);
    
    // Update stock
    inventory[productIndex].quantity -= quantity;
    saveInventory(inventory);
    
    // Log activity
    logActivity({
        userId: currentUser.id,
        userName: currentUser.name,
        action: 'sale',
        description: `Recorded sale of ${quantity} units of ${product.name} for ${formatNaira(sale.totalAmount)}`,
        timestamp: new Date().toISOString()
    });
    
    showNotification(`Sale recorded successfully! Invoice: ${sale.invoiceNumber}`, 'success');
    loadSales();
    updateDashboardStats();
    e.target.reset();
}

// Load Suppliers
function loadSuppliers() {
    const suppliers = getSuppliers();
    const container = document.getElementById('suppliersGrid');
    
    if (!container) return;
    
    container.innerHTML = suppliers.map(supplier => `
        <div class="supplier-card">
            <div class="supplier-icon">
                <i class="fas fa-truck"></i>
            </div>
            <h3>${supplier.name}</h3>
            <p class="supplier-category"><i class="fas fa-tag"></i> ${supplier.category}</p>
            <div class="supplier-details">
                <p><i class="fas fa-user"></i> ${supplier.contact}</p>
                <p><i class="fas fa-envelope"></i> ${supplier.email}</p>
                <p><i class="fas fa-phone"></i> ${supplier.phone}</p>
                <p><i class="fas fa-map-marker-alt"></i> ${supplier.address}</p>
            </div>
        </div>
    `).join('');
}

// Search Handler
function handleSearch(e) {
    const searchTerm = e.target.value.toLowerCase();
    if (!searchTerm) {
        loadWarehouseInventory();
        return;
    }
    
    const filtered = warehouseInventory.filter(item =>
        item.name.toLowerCase().includes(searchTerm) ||
        item.sku.toLowerCase().includes(searchTerm) ||
        item.category.toLowerCase().includes(searchTerm)
    );
    
    renderProducts(filtered);
}

// Helper Functions
function getStockStatus(quantity, minStock) {
    if (quantity <= minStock) {
        return { level: 'low', text: 'Low Stock', icon: 'fas fa-exclamation-triangle', class: 'badge-low' };
    } else if (quantity <= minStock * 3) {
        return { level: 'medium', text: 'Medium', icon: 'fas fa-box', class: 'badge-medium' };
    } else {
        return { level: 'high', text: 'In Stock', icon: 'fas fa-check-circle', class: 'badge-high' };
    }
}

function getStockStatusText(quantity, minStock) {
    const status = getStockStatus(quantity, minStock);
    return `<i class="${status.icon}"></i> ${status.text}`;
}

function getBadgeClass(quantity, minStock) {
    if (quantity <= minStock) return 'badge-low';
    if (quantity <= minStock * 3) return 'badge-medium';
    return 'badge-high';
}

function formatNaira(amount) {
    return '₦' + amount.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-NG', { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatTime(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return formatDate(dateString);
}

function getActivityIcon(action) {
    const icons = {
        login: 'fa-sign-in-alt',
        logout: 'fa-sign-out-alt',
        stock_update: 'fa-edit',
        transfer: 'fa-exchange-alt',
        sale: 'fa-shopping-cart',
        default: 'fa-info-circle'
    };
    return icons[action] || icons.default;
}
